from __future__ import annotations

import gc
import logging
import math
import os
import random
import sys
import time
import unicodedata
from collections import OrderedDict
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torch.nn.functional as F
from captum.attr import LayerIntegratedGradients
from transformers import AutoModelForMaskedLM, AutoTokenizer

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.analysis.explanation_stability import (
    compute_cosine_similarity,
    compute_spearman_rank_correlation,
    compute_top_k_jaccard_overlap,
)
from src.data.tokenization_experiment import align_target_word
from src.explanations.hindi_explanations import get_mlm_embedding_layer
from src.models.pll_scoring import score_sentence_pll

logger = logging.getLogger("dsafe.ml_service")

MODEL_SPECS: dict[str, dict[str, Any]] = {
    "muril": {
        "model_id": os.environ.get("MURIL_MODEL_PATH", "google/muril-base-cased"),
        "display_name": "MuRIL",
        "architecture": "BERT-base (Masked LM)",
        "tokenizer_type": "WordPiece",
        "vocab_size": 197285,
    },
    "xlm-r": {
        "model_id": os.environ.get("XLMR_MODEL_PATH", "FacebookAI/xlm-roberta-base"),
        "display_name": "XLM-RoBERTa",
        "architecture": "RoBERTa-base (Masked LM)",
        "tokenizer_type": "SentencePiece BPE",
        "vocab_size": 250002,
    },
}


def _resolve_device() -> torch.device:
    pref = os.environ.get("USE_GPU", "auto").lower()
    if pref == "false" or pref == "cpu":
        return torch.device("cpu")
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


DEVICE = _resolve_device()
MAX_CACHED_MODELS = int(os.environ.get("MAX_CACHED_MODELS", "2"))

_MODEL_CACHE: OrderedDict[str, tuple[Any, Any]] = OrderedDict()
_LOAD_ERRORS: dict[str, str] = {}


def _is_cached_locally(model_id: str) -> bool:
    if Path(model_id).exists():
        return True
    hf_hub = Path(os.environ.get("HF_HOME", Path.home() / ".cache" / "huggingface")) / "hub"
    slug = "models--" + model_id.replace("/", "--")
    return (hf_hub / slug).exists()


def get_models_status() -> list[dict[str, Any]]:
    statuses = []
    for key, spec in MODEL_SPECS.items():
        statuses.append({
            "key": key,
            "model_id": spec["model_id"],
            "display_name": spec["display_name"],
            "architecture": spec["architecture"],
            "tokenizer_type": spec["tokenizer_type"],
            "vocab_size": spec["vocab_size"],
            "loaded": key in _MODEL_CACHE,
            "cached_locally": _is_cached_locally(spec["model_id"]),
            "device": str(DEVICE),
            "error": _LOAD_ERRORS.get(key),
        })
    return statuses


def get_loaded_model_keys() -> list[str]:
    return list(_MODEL_CACHE.keys())


def load_model(key: str) -> tuple[Any, Any]:
    if key not in MODEL_SPECS:
        raise ValueError(f"Unknown model key: {key}")
    if key in _MODEL_CACHE:
        _MODEL_CACHE.move_to_end(key)
        return _MODEL_CACHE[key]

    spec = MODEL_SPECS[key]
    model_id = spec["model_id"]

    # Evict LRU model if cache limit reached
    while len(_MODEL_CACHE) >= MAX_CACHED_MODELS:
        evicted_key, _ = _MODEL_CACHE.popitem(last=False)
        logger.info("Evicted model %s from cache to respect MAX_CACHED_MODELS=%d", evicted_key, MAX_CACHED_MODELS)
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    try:
        local_only = _is_cached_locally(model_id)
        logger.info("Loading %s (local_files_only=%s) on %s", model_id, local_only, DEVICE)
        tokenizer = AutoTokenizer.from_pretrained(model_id, local_files_only=local_only)
        model = AutoModelForMaskedLM.from_pretrained(
            model_id,
            local_files_only=local_only,
            attn_implementation="eager",
        )
        model.to(DEVICE)
        model.eval()
        _MODEL_CACHE[key] = (model, tokenizer)
        _LOAD_ERRORS.pop(key, None)
        return model, tokenizer
    except Exception as exc:
        _LOAD_ERRORS[key] = str(exc)
        raise RuntimeError(f"Failed to load {model_id}: {exc}") from exc


def _detect_target_words(
    orig: str,
    mod: str | None,
    target_orig: str | None,
    target_mod: str | None,
) -> tuple[str, str | None, bool]:
    auto = False
    if target_orig and (mod is None or target_mod):
        return target_orig, target_mod, False

    orig_words = orig.split()
    if mod is None:
        if target_orig:
            return target_orig, None, False
        # Pick longest non-punctuation word as focal target
        clean_words = [w.strip("।.,!?;:\"'()[]") for w in orig_words]
        clean_words = [w for w in clean_words if w]
        chosen = max(clean_words, key=len) if clean_words else (orig_words[0] if orig_words else orig)
        return chosen, None, True

    mod_words = mod.split()
    if not target_orig or not target_mod:
        auto = True
        # Find first differing word from left, then right
        i = 0
        while i < len(orig_words) and i < len(mod_words) and orig_words[i] == mod_words[i]:
            i += 1
        if i < len(orig_words) and i < len(mod_words):
            t_o = target_orig or orig_words[i].strip("।.,!?;:\"'()[]")
            t_m = target_mod or mod_words[i].strip("।.,!?;:\"'()[]")
            return t_o, t_m, True
        # Fallback to longest word
        t_o = target_orig or (orig_words[min(i, len(orig_words) - 1)].strip("।.,!?;:\"'()[]") if orig_words else orig)
        t_m = target_mod or (mod_words[min(i, len(mod_words) - 1)].strip("।.,!?;:\"'()[]") if mod_words else mod)
        return t_o, t_m, True

    return target_orig, target_mod, auto


def _analyze_single_sentence(
    sentence: str,
    target_word: str,
    auto_detected: bool,
    model: Any,
    tokenizer: Any,
    method: str,
    ig_steps: int,
) -> tuple[dict[str, Any], dict[str, Any]]:
    sent_nfc = unicodedata.normalize("NFC", sentence.strip())
    target_nfc = unicodedata.normalize("NFC", target_word.strip())

    # 1. Tokenization & target alignment
    enc_offsets = tokenizer(
        sent_nfc,
        return_offsets_mapping=True,
        return_special_tokens_mask=True,
        truncation=True,
        max_length=512,
    )
    align = align_target_word(sent_nfc, target_nfc, enc_offsets, tokenizer)
    enc = tokenizer(sent_nfc, return_tensors="pt", truncation=True, max_length=512)
    input_ids = enc["input_ids"].to(DEVICE)
    attention_mask = enc["attention_mask"].to(DEVICE)
    tokens = tokenizer.convert_ids_to_tokens(input_ids[0].tolist())
    ids_list = input_ids[0].tolist()
    special_ids = set(tokenizer.all_special_ids)

    target_positions: list[int] = align.get("token_indices") or []
    if not target_positions and align.get("char_span") and enc_offsets.get("offset_mapping"):
        cs, ce = align["char_span"]
        for idx, (os_i, oe_i) in enumerate(enc_offsets["offset_mapping"]):
            if ids_list[idx] not in special_ids and os_i < ce and oe_i > cs:
                target_positions.append(idx)
    # Fallback if exact substring span failed (e.g. punctuation attached)
    if not target_positions:
        for idx, tok in enumerate(tokens):
            if ids_list[idx] in special_ids:
                continue
            clean_tok = tok.replace("▁", "").replace("##", "")
            if clean_tok and clean_tok in target_nfc:
                target_positions.append(idx)
                break

    target_pos_set = set(target_positions)
    target_subwords = [tokens[p] for p in target_positions]
    target_token_ids = [ids_list[p] for p in target_positions]

    # 2. PLL scoring (reusing canonical score_sentence_pll)
    pll_res = score_sentence_pll(sent_nfc, model, tokenizer, DEVICE, batch_size=16)
    tok_pll_map: dict[int, float] = {}
    score_idx = 0
    for pos, tid in enumerate(ids_list):
        if tid not in special_ids and score_idx < len(pll_res["token_scores"]):
            tok_pll_map[pos] = round(float(pll_res["token_scores"][score_idx][2]), 4)
            score_idx += 1

    mean_lp = float(pll_res["mean_log_prob"] or 0.0)
    mean_conf = float(math.exp(max(-20.0, min(0.0, mean_lp))))

    # 3. Top-5 MLM predictions at masked target position (first target subword)
    top_preds: list[dict[str, Any]] = []
    if target_positions and tokenizer.mask_token_id is not None:
        masked_ids = input_ids.clone()
        masked_ids[0, target_positions[0]] = tokenizer.mask_token_id
        with torch.inference_mode():
            out_mask = model(input_ids=masked_ids, attention_mask=attention_mask)
            probs = F.softmax(out_mask.logits[0, target_positions[0]], dim=-1)
            top_p, top_i = torch.topk(probs, k=5)
            for prob_val, tid_val in zip(top_p.tolist(), top_i.tolist()):
                top_preds.append({
                    "token": tokenizer.decode([tid_val]).strip() or tokenizer.convert_ids_to_tokens([tid_val])[0],
                    "probability": round(float(prob_val), 4),
                })

    # 4. Visible-target mean subword logit + Attention & IG attributions
    target_mean_logit: float | None = None
    attn_scores: list[float | None] = [None] * len(tokens)
    ig_signed: list[float | None] = [None] * len(tokens)
    ig_abs: list[float | None] = [None] * len(tokens)

    if target_positions:
        with torch.inference_mode():
            out = model(input_ids=input_ids, attention_mask=attention_mask, output_attentions=True)
            logits = out.logits[0]  # [seq, vocab]
            t_logits = [float(logits[p, tid].item()) for p, tid in zip(target_positions, target_token_ids)]
            target_mean_logit = round(sum(t_logits) / len(t_logits), 4)

            if method in ("attention", "both") and out.attentions:
                last_attn = out.attentions[-1][0].mean(dim=0)  # [seq, seq] mean over heads
                # Average attention from target-token queries to all keys
                q_vec = last_attn[target_positions, :].mean(dim=0).detach().cpu().numpy()
                for pos in range(len(tokens)):
                    if ids_list[pos] not in special_ids and pos not in target_pos_set:
                        attn_scores[pos] = round(float(q_vec[pos]), 6)

        if method in ("integrated_gradients", "both"):
            emb_layer = get_mlm_embedding_layer(model)
            pad_id = tokenizer.pad_token_id if tokenizer.pad_token_id is not None else 0
            baseline_ids = input_ids.clone()
            for pos in range(len(tokens)):
                if ids_list[pos] not in special_ids and pos not in target_pos_set:
                    baseline_ids[0, pos] = pad_id

            def _forward_fn(inp_ids: torch.Tensor, attn_m: torch.Tensor) -> torch.Tensor:
                outputs = model(input_ids=inp_ids, attention_mask=attn_m)
                vals = [outputs.logits[:, p, tid] for p, tid in zip(target_positions, target_token_ids)]
                return torch.stack(vals, dim=0).mean(dim=0)

            lig = LayerIntegratedGradients(_forward_fn, emb_layer)
            attrs = lig.attribute(
                inputs=input_ids,
                baselines=baseline_ids,
                additional_forward_args=(attention_mask,),
                n_steps=ig_steps,
                internal_batch_size=4,
            )
            tok_attrs = attrs.sum(dim=-1)[0].detach().cpu().numpy()
            for pos in range(len(tokens)):
                if ids_list[pos] not in special_ids and pos not in target_pos_set:
                    val = float(tok_attrs[pos])
                    ig_signed[pos] = round(val, 6)
                    ig_abs[pos] = round(abs(val), 6)

    token_items = []
    for pos, (tok, tid) in enumerate(zip(tokens, ids_list)):
        token_items.append({
            "position": pos,
            "token": tok,
            "token_id": int(tid),
            "is_target": pos in target_pos_set,
            "is_special": tid in special_ids,
            "pll_log_prob": tok_pll_map.get(pos),
            "attention_score": attn_scores[pos],
            "ig_signed": ig_signed[pos],
            "ig_abs": ig_abs[pos],
        })

    result_dict = {
        "sentence": sent_nfc,
        "target_word": target_nfc,
        "target_auto_detected": auto_detected,
        "target_subwords": target_subwords,
        "target_subword_count": len(target_positions),
        "is_single_subword": len(target_positions) == 1,
        "total_tokens": len(tokens),
        "scored_tokens": int(pll_res["scored_token_count"]),
        "pll_sum": round(float(pll_res["pll_sum"]), 4),
        "mean_log_prob": round(mean_lp, 4),
        "mean_prob_confidence": round(mean_conf, 4),
        "target_mean_logit": target_mean_logit,
        "top_predictions_for_target": top_preds,
        "token_attributions": token_items,
    }
    internal_state = {
        "input_ids": input_ids,
        "attention_mask": attention_mask,
        "target_positions": target_positions,
        "target_token_ids": target_token_ids,
        "target_mean_logit": target_mean_logit,
        "token_items": token_items,
    }
    return result_dict, internal_state


def _compute_live_stability(
    orig_items: list[dict[str, Any]],
    mod_items: list[dict[str, Any]],
    method_key: str,
) -> dict[str, Any]:
    score_field = "attention_score" if method_key == "attention" else "ig_abs"

    def _ctx_list(items: list[dict[str, Any]]) -> list[tuple[str, float]]:
        out = []
        for it in items:
            if not it["is_special"] and not it["is_target"] and it[score_field] is not None:
                norm_tok = it["token"].replace("▁", "").replace("##", "")
                out.append((norm_tok, float(it[score_field])))
        return out

    o_ctx = _ctx_list(orig_items)
    m_ctx = _ctx_list(mod_items)

    # Greedy sequential alignment of shared normalized context tokens
    aligned_o: list[float] = []
    aligned_m: list[float] = []
    used_m = set()
    for tok_o, val_o in o_ctx:
        for idx_m, (tok_m, val_m) in enumerate(m_ctx):
            if idx_m not in used_m and tok_o == tok_m:
                used_m.add(idx_m)
                aligned_o.append(val_o)
                aligned_m.append(val_m)
                break

    if len(aligned_o) < 3:
        return {
            "method": method_key,
            "aligned_context_tokens": len(aligned_o),
            "spearman_rho": None,
            "cosine_similarity": compute_cosine_similarity(aligned_o, aligned_m) if len(aligned_o) >= 1 else None,
            "top_k_jaccard": None,
            "note": "Fewer than 3 aligned context tokens; Spearman rank correlation requires >= 3.",
        }

    rho_res = compute_spearman_rank_correlation(aligned_o, aligned_m)
    rho = rho_res[0] if isinstance(rho_res, tuple) else rho_res
    cos_res = compute_cosine_similarity(aligned_o, aligned_m)
    cos = cos_res[0] if isinstance(cos_res, tuple) else cos_res
    jac_res = compute_top_k_jaccard_overlap(aligned_o, aligned_m, k=max(1, len(aligned_o) // 3))
    jac = jac_res[0] if isinstance(jac_res, tuple) else jac_res
    return {
        "method": method_key,
        "aligned_context_tokens": len(aligned_o),
        "spearman_rho": round(float(rho), 4) if rho is not None and not math.isnan(float(rho)) else None,
        "cosine_similarity": round(float(cos), 4) if cos is not None and not math.isnan(float(cos)) else None,
        "top_k_jaccard": round(float(jac), 4) if jac is not None and not math.isnan(float(jac)) else None,
        "note": "Computed under Visible-Target Protocol across aligned non-target context tokens.",
    }


def _compute_live_faithfulness(
    state: dict[str, Any],
    model: Any,
    tokenizer: Any,
    method_key: str,
    fraction: float,
) -> dict[str, Any] | None:
    target_positions = state["target_positions"]
    target_token_ids = state["target_token_ids"]
    s0 = state["target_mean_logit"]
    if not target_positions or s0 is None or tokenizer.mask_token_id is None:
        return None

    score_field = "attention_score" if method_key == "attention" else "ig_abs"
    ctx = [
        (it["position"], float(it[score_field]))
        for it in state["token_items"]
        if not it["is_special"] and not it["is_target"] and it[score_field] is not None
    ]
    if len(ctx) < 2:
        return None

    k = max(1, math.ceil(fraction * len(ctx)))
    k = min(k, len(ctx) - 1)
    sorted_ctx = sorted(ctx, key=lambda x: x[1], reverse=True)
    top_pos = [p for p, _ in sorted_ctx[:k]]
    bot_pos = [p for p, _ in sorted_ctx[-k:]]

    def _masked_drop(positions_to_mask: list[int]) -> float:
        m_ids = state["input_ids"].clone()
        for p in positions_to_mask:
            m_ids[0, p] = tokenizer.mask_token_id
        with torch.inference_mode():
            out = model(input_ids=m_ids, attention_mask=state["attention_mask"])
            vals = [float(out.logits[0, tp, tid].item()) for tp, tid in zip(target_positions, target_token_ids)]
            s_masked = sum(vals) / len(vals)
        return round(s0 - s_masked, 4)

    d_top = _masked_drop(top_pos)
    d_bot = _masked_drop(bot_pos)
    rng = random.Random(42)
    all_ctx_pos = [p for p, _ in ctx]
    rand_drops = [_masked_drop(rng.sample(all_ctx_pos, k)) for _ in range(3)]
    d_rand = round(sum(rand_drops) / len(rand_drops), 4)
    return {
        "k_tokens": k,
        "top_k_drop": d_top,
        "bottom_k_drop": d_bot,
        "random_k_drop": d_rand,
        "gap": round(d_top - d_bot, 4),
    }


def run_live_experiment(req: dict[str, Any]) -> dict[str, Any]:
    orig = req["original_sentence"]
    mod = req.get("modified_sentence")
    model_keys = ["muril", "xlm-r"] if req["model"] == "both" else [req["model"]]
    method = req.get("explanation_method", "both")
    ig_steps = int(req.get("ig_steps", 20))
    frac = float(req.get("masking_fraction", 0.20))
    run_faith = bool(req.get("run_faithfulness", True))

    t_orig, t_mod, auto_det = _detect_target_words(
        orig, mod, req.get("target_original"), req.get("target_modified")
    )

    results = []
    for mk in model_keys:
        t0 = time.perf_counter()
        model, tokenizer = load_model(mk)
        orig_res, orig_state = _analyze_single_sentence(
            orig, t_orig, auto_det, model, tokenizer, method, ig_steps
        )
        mod_res = None
        mod_state = None
        if mod is not None:
            mod_res, mod_state = _analyze_single_sentence(
                mod, t_mod or t_orig, auto_det, model, tokenizer, method, ig_steps
            )

        methods_run = ["attention", "integrated_gradients"] if method == "both" else [method]
        stability_list = []
        faith_list = []

        if mod_res is not None:
            for meth in methods_run:
                stability_list.append(
                    _compute_live_stability(orig_res["token_attributions"], mod_res["token_attributions"], meth)
                )

        if run_faith:
            for meth in methods_run:
                f_orig = _compute_live_faithfulness(orig_state, model, tokenizer, meth, frac)
                f_mod = _compute_live_faithfulness(mod_state, model, tokenizer, meth, frac) if mod_state else None
                if f_orig or f_mod:
                    faith_list.append({
                        "masking_fraction": frac,
                        "k_tokens": (f_orig or f_mod)["k_tokens"],
                        "method": meth,
                        "original_top_k_drop": f_orig["top_k_drop"] if f_orig else None,
                        "original_bottom_k_drop": f_orig["bottom_k_drop"] if f_orig else None,
                        "original_random_k_drop": f_orig["random_k_drop"] if f_orig else None,
                        "original_gap": f_orig["gap"] if f_orig else None,
                        "modified_top_k_drop": f_mod["top_k_drop"] if f_mod else None,
                        "modified_bottom_k_drop": f_mod["bottom_k_drop"] if f_mod else None,
                        "modified_random_k_drop": f_mod["random_k_drop"] if f_mod else None,
                        "modified_gap": f_mod["gap"] if f_mod else None,
                        "note": "D = s(x,w) - s(x_masked,w). Positive gap means erasing top-k context lowers target logit more than bottom-k.",
                    })

        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 1)
        limitations = [
            "Live zero-shot inference on frozen pretrained MLM weights (no model training/fine-tuning performed).",
            "Lower MeanLogP reflects model predictability under subword masking, not human grammaticality.",
        ]
        if not orig_res["is_single_subword"] or (mod_res and not mod_res["is_single_subword"]):
            limitations.append("Multi-subword target detected: logit attribution uses mean-subword-logit pooling.")

        delta_mean_lp = round(mod_res["mean_log_prob"] - orig_res["mean_log_prob"], 4) if mod_res else None
        preferred = None
        if delta_mean_lp is not None:
            preferred = "original" if delta_mean_lp < 0 else ("modified" if delta_mean_lp > 0 else "tie")

        results.append({
            "model_key": mk,
            "model_id": MODEL_SPECS[mk]["model_id"],
            "display_name": MODEL_SPECS[mk]["display_name"],
            "inference_time_ms": elapsed_ms,
            "original": orig_res,
            "modified": mod_res,
            "delta_target_subwords": (mod_res["target_subword_count"] - orig_res["target_subword_count"]) if mod_res else None,
            "delta_total_tokens": (mod_res["total_tokens"] - orig_res["total_tokens"]) if mod_res else None,
            "delta_pll_sum": round(mod_res["pll_sum"] - orig_res["pll_sum"], 4) if mod_res else None,
            "delta_mean_log_prob": delta_mean_lp,
            "delta_confidence": round(mod_res["mean_prob_confidence"] - orig_res["mean_prob_confidence"], 4) if mod_res else None,
            "preferred_sentence": preferred,
            "stability": stability_list,
            "faithfulness": faith_list,
            "limitations": limitations,
        })

    cross_agree = None
    if len(results) == 2 and mod is not None:
        p1 = results[0]["preferred_sentence"]
        p2 = results[1]["preferred_sentence"]
        cross_agree = {
            "agree": p1 == p2,
            "muril_preferred": p1,
            "xlmr_preferred": p2,
        }

    return {
        "mode": "pair" if mod is not None else "single",
        "is_live_inference": True,
        "disclaimer": "Live zero-shot inference from frozen pretrained models (not training and not part of the N=1,679 official benchmark).",
        "results": results,
        "cross_model_agreement": cross_agree,
    }
