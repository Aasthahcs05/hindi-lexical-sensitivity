from __future__ import annotations

import json
import math
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("DATA_DIR", PROJECT_ROOT / "data" / "final"))
RESULTS_DIR = Path(os.environ.get("RESULTS_DIR", PROJECT_ROOT / "results" / "runs" / "scaleup_rerun"))


def _wilson_ci(k: int, n: int, z: float = 1.959963984540054) -> tuple[float, float]:
    if n <= 0:
        return (0.0, 0.0)
    p = k / n
    denom = 1.0 + z * z / n
    center = (p + z * z / (2.0 * n)) / denom
    half = z * math.sqrt((p * (1.0 - p) + z * z / (4.0 * n)) / n) / denom
    return (round((center - half) * 100.0, 2), round((center + half) * 100.0, 2))


def _t_ci(values: pd.Series) -> tuple[float | None, float | None]:
    vals = values.dropna()
    n = len(vals)
    if n < 2:
        return (None, None)
    mean = float(vals.mean())
    se = float(vals.std(ddof=1)) / math.sqrt(n)
    if se == 0.0:
        return (round(mean, 4), round(mean, 4))
    lo, hi = stats.t.interval(0.95, df=n - 1, loc=mean, scale=se)
    return (round(float(lo), 4), round(float(hi), 4))


def _fisher_z_ci(r: float, n: int) -> tuple[float | None, float | None]:
    if n <= 3 or abs(r) >= 1.0:
        return (None, None)
    z = math.atanh(r)
    se = 1.0 / math.sqrt(n - 3)
    lo = math.tanh(z - 1.959963984540054 * se)
    hi = math.tanh(z + 1.959963984540054 * se)
    return (round(lo, 4), round(hi, 4))


def _read_csv_records(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    df = pd.read_csv(path)
    df = df.replace({np.nan: None})
    return df.to_dict(orient="records")


@lru_cache(maxsize=1)
def get_project_overview() -> dict[str, Any]:
    overview_path = RESULTS_DIR / "dashboard_data" / "dataset_overview.json"
    overview: dict[str, Any] = {}
    if overview_path.exists():
        with open(overview_path, "r", encoding="utf-8") as f:
            overview = json.load(f)

    reconcile_path = DATA_DIR / "COMPLETE_2000_ROW_RECONCILIATION.csv"
    primary_path = DATA_DIR / "PRIMARY_BENCHMARK_ADJUDICATED.csv"
    template_path = DATA_DIR / "TEMPLATE_SENSITIVITY_BENCHMARK.csv"
    aux_path = DATA_DIR / "AUXILIARY_MULTIWORD_PROBE.csv"

    reconcile_counts = {}
    if reconcile_path.exists():
        rec_df = pd.read_csv(reconcile_path)
        if "cohort_assignment" in rec_df.columns:
            reconcile_counts = rec_df["cohort_assignment"].value_counts().to_dict()

    return {
        "title": "Beyond Tokenization: Spelling Perturbations, Explanation Stability and Faithfulness in Devanagari (D-SAFE)",
        "scope": "Primary Adjudicated Benchmark (N = 1,679 pairs) | Two-Model Zero-Shot MLM Evaluation (MuRIL & XLM-RoBERTa)",
        "dataset_overview": overview,
        "cohorts": {
            "raw_candidate_pool": 2000,
            "primary_adjudicated": len(pd.read_csv(primary_path)) if primary_path.exists() else 1679,
            "template_sensitivity": len(pd.read_csv(template_path)) if template_path.exists() else 1957,
            "auxiliary_multiword": len(pd.read_csv(aux_path)) if aux_path.exists() else 12,
            "historical_pilot": 200,
            "reconciliation_breakdown": reconcile_counts,
        },
        "models": [
            {
                "key": "muril",
                "model_id": "google/muril-base-cased",
                "display_name": "MuRIL",
                "architecture": "BERT-base (Masked LM)",
                "tokenizer": "WordPiece (197,285 vocab)",
                "parameters": "237.8M",
                "focus": "17 Indian languages + English",
            },
            {
                "key": "xlm-r",
                "model_id": "FacebookAI/xlm-roberta-base",
                "display_name": "XLM-RoBERTa",
                "architecture": "RoBERTa-base (Masked LM)",
                "tokenizer": "SentencePiece BPE (250,002 vocab)",
                "parameters": "278.3M",
                "focus": "100 languages (CommonCrawl)",
            },
        ],
        "key_findings": [
            {
                "id": "tokenization_collapse",
                "label": "Single-Subword Collapse (Spelling)",
                "muril": "91.7% -> 20.1% (-71.6 pp)",
                "xlmr": "62.3% -> 6.4% (-55.9 pp)",
                "detail": "Devanagari matra/halant perturbations fracture canonical subword entries.",
            },
            {
                "id": "pll_sensitivity",
                "label": "Mean ΔMeanLogP (Spelling)",
                "muril": "-1.2045 (83.2% orig pref)",
                "xlmr": "-0.8864 (76.4% orig pref)",
                "detail": "Cross-model directional agreement 73.67% overall (rs = +0.5496, p < 1e-15).",
            },
            {
                "id": "stability_faithfulness_decoupling",
                "label": "Stability vs Faithfulness (RQ5)",
                "muril": "Attn rho=0.8027 | Gap=-1.31 (39.6%)",
                "xlmr": "Attn rho=0.6258 | Gap=+3.02 (65.6%)",
                "detail": "Empirically decoupled (|rho| < 0.08, R^2 < 0.006); strict MuRIL Attn rho=-0.1924 (p=0.0067).",
            },
        ],
    }


@lru_cache(maxsize=1)
def get_dataset_summary() -> dict[str, Any]:
    primary_df = pd.read_csv(DATA_DIR / "PRIMARY_BENCHMARK_ADJUDICATED.csv")
    tracks = _read_csv_records(RESULTS_DIR / "dashboard_data" / "dataset_tracks.csv")
    adjudication_log = _read_csv_records(DATA_DIR / "ADJUDICATION_LOG.csv")

    return {
        "total_pairs": int(len(primary_df)),
        "unique_original_sentences": int(primary_df["original_sentence"].nunique()),
        "unique_target_original": int(primary_df["target_original"].nunique()),
        "track_counts": primary_df["track"].value_counts().to_dict(),
        "contrast_label_counts": primary_df["contrast_label"].value_counts().to_dict(),
        "grammatical_original_counts": primary_df["grammatical_original"].value_counts().to_dict(),
        "grammatical_contrast_counts": primary_df["grammatical_contrast"].value_counts().to_dict(),
        "tracks": tracks,
        "adjudication_log_count": len(adjudication_log),
        "provenance": "team_authored (dual-annotator review + ADJUDICATION_LOG.csv)",
    }


def query_dataset_samples(
    search: str = "",
    track: str = "ALL",
    contrast_label: str = "ALL",
    page: int = 1,
    page_size: int = 25,
) -> dict[str, Any]:
    df = pd.read_csv(RESULTS_DIR / "dashboard_data" / "pair_level_master.csv")
    # Pivot or keep unique pairs enriched with both models' metrics
    primary_df = pd.read_csv(DATA_DIR / "PRIMARY_BENCHMARK_ADJUDICATED.csv")

    if track != "ALL":
        primary_df = primary_df[primary_df["track"] == track]
    if contrast_label != "ALL":
        primary_df = primary_df[primary_df["contrast_label"] == contrast_label]
    if search.strip():
        q = search.strip().lower()
        mask = (
            primary_df["pair_id"].astype(str).str.lower().str.contains(q, na=False)
            | primary_df["original_sentence"].astype(str).str.lower().str.contains(q, na=False)
            | primary_df["contrast_sentence"].astype(str).str.lower().str.contains(q, na=False)
            | primary_df["target_original"].astype(str).str.lower().str.contains(q, na=False)
            | primary_df["target_contrast"].astype(str).str.lower().str.contains(q, na=False)
            | primary_df["intended_meaning_en"].astype(str).str.lower().str.contains(q, na=False)
        )
        primary_df = primary_df[mask]

    total = len(primary_df)
    start = (page - 1) * page_size
    end = start + page_size
    page_df = primary_df.iloc[start:end].replace({np.nan: None})

    # Attach model metrics from pair_level_master for these pair_ids
    pids = set(page_df["pair_id"].tolist())
    sub_master = df[df["pair_id"].isin(pids)].replace({np.nan: None})
    metrics_by_pair: dict[str, dict[str, Any]] = {}
    for rec in sub_master.to_dict(orient="records"):
        pid = rec["pair_id"]
        mkey = "muril" if "muril" in str(rec["model_name"]).lower() else "xlm_r"
        metrics_by_pair.setdefault(pid, {})[mkey] = rec

    rows = []
    for rec in page_df.to_dict(orient="records"):
        rec["model_metrics"] = metrics_by_pair.get(rec["pair_id"], {})
        rows.append(rec)

    return {
        "total": int(total),
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
        "rows": rows,
    }


@lru_cache(maxsize=1)
def get_tokenization_and_scoring_results() -> dict[str, Any]:
    tok_summary = _read_csv_records(RESULTS_DIR / "dashboard_data" / "tokenization_summary.csv")
    tok_df = pd.read_csv(RESULTS_DIR / "tokenization" / "tokenization_results.csv")

    # Add exact 95% Wilson CIs to tokenization summary
    for row in tok_summary:
        sub = tok_df[(tok_df["model_name"] == row["model_name"]) & (tok_df["track"] == row["track"])]
        n = len(sub)
        if n > 0:
            c_orig = int(sub["target_orig_token_count"].eq(1).sum())
            c_cont = int(sub["target_cont_token_count"].eq(1).sum())
            row["orig_single_ci_95"] = list(_wilson_ci(c_orig, n))
            row["cont_single_ci_95"] = list(_wilson_ci(c_cont, n))
            row["pp_change"] = round(float(row["pct_single_subword_cont_target"]) - float(row["pct_single_subword_orig_target"]), 1)

    scoring_summary = _read_csv_records(RESULTS_DIR / "dashboard_data" / "scoring_summary.csv")
    pll_df = pd.read_csv(RESULTS_DIR / "scoring" / "pll_scoring_results.csv")
    for row in scoring_summary:
        sub = pll_df[(pll_df["model_name"] == row["model_name"]) & (pll_df["track"] == row["track"])]
        lo, hi = _t_ci(sub["delta_mean_log_prob"])
        row["delta_mean_logp_ci_95"] = [lo, hi]
        n = len(sub)
        if n > 0:
            row["orig_preferred_meanlogp_rate"] = round(float(sub["delta_mean_log_prob"].lt(0).sum()) / n, 4)

    desc_stats = _read_csv_records(RESULTS_DIR / "analysis" / "descriptive_statistics.csv")
    model_comp = _read_csv_records(RESULTS_DIR / "analysis" / "model_comparison.csv")

    # Scatter / distribution sample for interactive Plotly fig1-fig4 (all 1,679 pairs)
    comb_df = pd.read_csv(RESULTS_DIR / "analysis" / "combined_pair_level_results.csv")
    keep_cols = [
        "pair_id", "model_name", "track", "delta_token_count_excl",
        "delta_target_token_count", "delta_mean_log_prob", "delta_pll_sum",
        "orig_target_token_count", "cont_target_token_count"
    ]
    avail_cols = [c for c in keep_cols if c in comb_df.columns]
    clean_comb = comb_df[avail_cols].copy()
    # Ensure numeric types and expose stable field names
    for num_col in ["delta_token_count_excl", "delta_target_token_count", "delta_mean_log_prob", "delta_pll_sum", "orig_target_token_count", "cont_target_token_count"]:
        if num_col in clean_comb.columns:
            clean_comb[num_col] = pd.to_numeric(clean_comb[num_col], errors="coerce")
    if "delta_mean_log_prob" in clean_comb.columns:
        clean_comb["delta_mean_logp"] = clean_comb["delta_mean_log_prob"]
    if "delta_token_count_excl" in clean_comb.columns:
        clean_comb["delta_tokens_excl_special"] = clean_comb["delta_token_count_excl"]
    pair_points = clean_comb.replace({np.nan: None}).to_dict(orient="records")

    # First 10 spelling pairs (both MuRIL & XLM-R rows) for interactive inspection
    sp_tok_all = tok_df[tok_df["track"] == "REALISTIC_SPELLING_ERROR"]
    sample_pids = sp_tok_all["pair_id"].drop_duplicates().head(10).tolist()
    sp_examples = (
        sp_tok_all[sp_tok_all["pair_id"].isin(sample_pids)][
            [
                "pair_id", "model_name", "target_original", "target_contrast",
                "target_orig_tokens", "target_orig_token_count",
                "target_cont_tokens", "target_cont_token_count",
                "delta_target_token_count",
            ]
        ]
        .replace({np.nan: None})
        .to_dict(orient="records")
    )

    return {
        "tokenization_summary": tok_summary,
        "scoring_summary": scoring_summary,
        "descriptive_statistics": desc_stats,
        "model_comparison": model_comp,
        "pair_points": pair_points,
        "spelling_examples": sp_examples,
    }


@lru_cache(maxsize=1)
def get_stability_and_faithfulness_results() -> dict[str, Any]:
    stab_summary = _read_csv_records(RESULTS_DIR / "dashboard_data" / "stability_summary.csv")
    rel_df = pd.read_csv(RESULTS_DIR / "dashboard_data" / "stability_faithfulness_relationship.csv")

    # Enrich stability summary with exact 95% t-CIs
    for row in stab_summary:
        m = row["model_name"]
        meth = row["method"]
        sub_name = row["subset"]
        if sub_name == "all_scorable_pooled":
            g = rel_df[(rel_df["model_name"] == m) & (rel_df["method"] == meth)]
        elif sub_name == "strict_single_subword":
            g = rel_df[(rel_df["model_name"] == m) & (rel_df["method"] == meth) & (rel_df["subset"] == "strict_single_subword")]
        else:
            g = rel_df[(rel_df["model_name"] == m) & (rel_df["method"] == meth) & (rel_df["subset"] == "all_scorable")]
        row["rho_ci_95"] = list(_t_ci(g["visible_target_stability_rho"]))
        row["cosine_ci_95"] = list(_t_ci(g["visible_target_cosine_similarity"]))

    faith_summary = _read_csv_records(RESULTS_DIR / "dashboard_data" / "faithfulness_summary.csv")

    # Compute exact tie-corrected Spearman & Pearson correlations + 95% CIs for RQ5
    rq5_correlations = []
    for (m, meth), grp in rel_df.groupby(["model_name", "method"]):
        x = grp["visible_target_stability_rho"].dropna()
        y = grp["mean_faithfulness_gap_f20"].dropna()
        idx = x.index.intersection(y.index)
        n = len(idx)
        rs, ps = stats.spearmanr(x.loc[idx], y.loc[idx])
        rp, pp = stats.pearsonr(x.loc[idx], y.loc[idx])
        rq5_correlations.append({
            "model_name": m,
            "method": meth,
            "subset": "all_scorable_pooled",
            "n": int(n),
            "spearman_rho": round(float(rs), 4),
            "spearman_p": round(float(ps), 4),
            "spearman_ci_95": list(_fisher_z_ci(float(rs), n)),
            "pearson_r": round(float(rp), 4),
            "pearson_p": round(float(pp), 4),
            "pearson_ci_95": list(_fisher_z_ci(float(rp), n)),
        })

    for (m, meth, sub), grp in rel_df.groupby(["model_name", "method", "subset"]):
        x = grp["visible_target_stability_rho"].dropna()
        y = grp["mean_faithfulness_gap_f20"].dropna()
        idx = x.index.intersection(y.index)
        n = len(idx)
        rs, ps = stats.spearmanr(x.loc[idx], y.loc[idx])
        rp, pp = stats.pearsonr(x.loc[idx], y.loc[idx])
        rq5_correlations.append({
            "model_name": m,
            "method": meth,
            "subset": sub if sub != "all_scorable" else "multi_subword_remainder",
            "n": int(n),
            "spearman_rho": round(float(rs), 4),
            "spearman_p": round(float(ps), 4),
            "spearman_ci_95": list(_fisher_z_ci(float(rs), n)),
            "pearson_r": round(float(rp), 4),
            "pearson_p": round(float(pp), 4),
            "pearson_ci_95": list(_fisher_z_ci(float(rp), n)),
        })

    corr_matrix = _read_csv_records(RESULTS_DIR / "analysis" / "correlation_results.csv")
    scatter_points = rel_df[
        [
            "pair_id", "model_name", "method", "subset",
            "visible_target_stability_rho", "visible_target_cosine_similarity",
            "mean_faithfulness_gap_f20",
        ]
    ].replace({np.nan: None}).to_dict(orient="records")

    return {
        "stability_summary": stab_summary,
        "faithfulness_summary": faith_summary,
        "rq5_correlations": rq5_correlations,
        "correlation_matrix": corr_matrix,
        "scatter_points": scatter_points,
    }


def get_figures_inventory() -> list[dict[str, Any]]:
    fig_dir = RESULTS_DIR / "figures"
    figs = [
        {"id": "fig1", "filename": "fig1_delta_meanlp_by_track.png", "title": "ΔMeanLogP Distribution by Track", "page": "Tokenization & Model Analysis", "interactive": True},
        {"id": "fig2", "filename": "fig2_token_delta_vs_meanlp.png", "title": "Sentence Token Inflation vs ΔMeanLogP", "page": "Tokenization & Model Analysis", "interactive": True},
        {"id": "fig3", "filename": "fig3_target_token_delta_vs_meanlp.png", "title": "Target Subword Fragmentation vs ΔMeanLogP", "page": "Tokenization & Model Analysis", "interactive": True},
        {"id": "fig4", "filename": "fig4_model_comparison_scatter.png", "title": "Cross-Model ΔMeanLogP Correlation (MuRIL vs XLM-R)", "page": "Tokenization & Model Analysis", "interactive": True},
        {"id": "fig5", "filename": "fig5_direction_agreement.png", "title": "Cross-Model Directional Agreement Rates", "page": "Tokenization & Model Analysis", "interactive": True},
        {"id": "fig6", "filename": "fig6_explanation_stability.png", "title": "Pooled Explanation Stability (Attention vs IG)", "page": "Explainability & Research Results", "interactive": True},
        {"id": "fig7", "filename": "fig7_faithfulness_interventions.png", "title": "Faithfulness Erasure Interventions (Top-k, Bottom-k, Random-k)", "page": "Explainability & Research Results", "interactive": True},
        {"id": "fig8", "filename": "fig8_stability_vs_faithfulness.png", "title": "Stability vs Faithfulness Decoupling (Tie-Corrected Spearman)", "page": "Explainability & Research Results", "interactive": True},
    ]
    for item in figs:
        item["exists_on_disk"] = (fig_dir / item["filename"]).exists()
    return figs
