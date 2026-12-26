# Master Project Knowledge & Dashboard Handoff: Devanagari Hindi Lexical Sensitivity, Explanation Stability, and Faithfulness (D-SAFE)

> **Scope Notice (OLD PROJECT ONLY):** This document reconstructs and documents **only** the completed two-model Devanagari Hindi XAI research project (*"Beyond Tokenization: Spelling Perturbations, Explanation Stability and Faithfulness in Devanagari"* / **D-SAFE**) based on the ~2,000-row candidate benchmark (reconciled to **$N = 1,679$ primary adjudicated pairs**; with a preserved **$N = 200$ historical pilot**). Any separate newer generation (5,000 pairs, 3 models including IndicBERTv2, or Hindi DAPT) is **EXCLUDED — NEW SCALE-UP** (and no such 5,000-pair/IndicBERTv2/DAPT files exist in this repository).

---

## 1. Project Identity and Plain-Language Overview

- **Formal Manuscript Title (`VERIFIED FROM MANUSCRIPT`):** *Beyond Tokenization: Spelling Perturbations, Explanation Stability and Faithfulness in Devanagari* (short framework name: **D-SAFE**).
- **Repository / Project Root:** `c:\Users\Friends\Downloads\hindi-lexical-sensitivity (3)\hindi-lexical-sensitivity` (GitHub: `https://github.com/Aasthahcs05/hindi-lexical-sensitivity.git`, branch `main`).
- **Domain:** Multilingual Natural Language Processing (NLP), Devanagari Hindi Orthography, Subword Tokenization, Masked Language Model (MLM) Scoring, and Explainable AI (XAI).
- **Plain-Language Summary:** When someone writes a Hindi word in Devanagari with a small realistic spelling mistake—for example, swapping a short vowel diacritic (*matra*) for a long one (`पानी` $\to$ `पानि`) or altering a conjunct (*halant*/*akshara*) (`विद्यार्थी` $\to$ `विद्दार्थी`)—a human reader still understands the intended word. However, pretrained masked language models (MuRIL and XLM-RoBERTa) frequently break the misspelled word into multiple tiny subword pieces, assign the sentence a much lower pseudo-log-likelihood score, and shift which surrounding context words their explanation methods (Self-Attention and Integrated Gradients) highlight. Crucially, this project tests whether **explanation stability** (do explanations stay similar under spelling noise?) tracks **explanation faithfulness** (do the highlighted context tokens actually drive the model's prediction when erased?). The central empirical discovery is that **stability and faithfulness are decoupled** ($|\rho| < 0.08$ across $N = 1,005$ spelling pairs): MuRIL Attention is the *most stable* ($\rho = 0.8027$) yet *unfaithful* under erasure (mean gap $-1.31$, win rate $39.6\%$), whereas XLM-RoBERTa Attention is *less stable* ($\rho = 0.6258$) yet *faithful* (mean gap $+3.02$, win rate $65.6\%$).

---

## 2. Motivation, Objectives, Research Questions, Contributions, and Limitations

### 2.1 Scientific Motivation
1. **Devanagari Abugida Structure:** Unlike Latin alphabets where typos are mostly isolated character swaps, Devanagari encodes syllables (*aksharas*) via consonant bases, dependent vowel signs (*matras*), and virama/halant conjuncts. A single *matra* inversion or dropped *halant* destroys canonical subword vocabulary entries and fragments the target word.
2. **Predictability vs. Linguistic Acceptability:** Lower MLM pseudo-log-likelihood (PLL) reflects lower model predictability under a specific tokenization and masking protocol, **not** human grammaticality or semantic equivalence. Therefore, comparisons are strictly within-model on minimal pairs ($S_{\text{orig}}$ vs. $S_{\text{cont}}$).
3. **Stability vs. Faithfulness in XAI:** Applied XAI work often treats attribution stability under small input perturbations as a proxy for explanation quality. D-SAFE directly tests whether stability correlates with causal faithfulness under discrete context erasure.

### 2.2 Research Questions (`VERIFIED FROM MANUSCRIPT`, `d- safee(1)` pp. 1–2)
- **RQ1:** How do spelling errors, synonyms, and context substitutions change target-word subword fertility?
- **RQ2:** How far do they lower the pseudo-log-likelihood (PLL) of the target/sentence?
- **RQ3:** Do the two models (MuRIL and XLM-RoBERTa) agree on which sentence of a pair they prefer?
- **RQ4:** How stable are Attention and Integrated Gradients (IG) explanations under spelling variation, and do the highlighted context tokens matter when they are erased?
- **RQ5:** Does explanation stability predict explanation faithfulness?

### 2.3 Core Contributions
1. **Audited Devanagari Minimal-Pair Benchmark ($N = 1,679$):** Reconciled from 2,000 raw candidate rows into three tracks: `VALID_WORD_CONTEXT` ($312$), `SYNONYM_SUBSTITUTION` ($362$), and `REALISTIC_SPELLING_ERROR` ($1,005$), with supporting cohorts kept strictly separate.
2. **Subword Fragmentation & PLL Quantification:** Demonstrates severe single-subword collapse under Devanagari spelling errors ($-71.6\text{ pp}$ in MuRIL; $-55.9\text{ pp}$ in XLM-RoBERTa) and distinct model-level PLL sensitivity patterns.
3. **Visible-Target Stability Protocol:** Identifies and resolves the **Masked-Target Stability Artifact** (masking the target word in both sentences erases the spelling difference, producing an illusory $\rho = 1.0, \cos = 1.0$) by keeping the target word visible during attribution and context erasure.
4. **Empirical Proof of Stability–Faithfulness Decoupling:** Shows across $1,005$ spelling pairs ($2,010$ evaluated sentences per masking fraction) that stability explains $< 0.6\%$ of faithfulness variance ($R^2 < 0.006$) and even correlates negatively in strict single-subword MuRIL Attention ($N=197, \rho = -0.1924, p = 0.0067$).

### 2.4 Key Limitations (`VERIFIED FROM SOURCE CODE` & `VERIFIED FROM MANUSCRIPT`)
- **Two-Model Scope:** Only `google/muril-base-cased` and `FacebookAI/xlm-roberta-base` are evaluated; findings cannot be generalized to all Indic or autoregressive LLMs.
- **Constructed Benchmark:** Pairs are `team_authored` (`PRIMARY_BENCHMARK_ADJUDICATED.csv`), not sampled from naturalistic web/social-media corpora.
- **Strict Single-Subword Selection Bias:** Only $52/1,005$ ($5.2\%$) XLM-RoBERTa pairs and $197/1,005$ ($19.6\%$) MuRIL pairs have $T(w_o)=1 \land T(w_p)=1$; pooled analysis relies on mean-logit aggregation across subwords.
- **Out-of-Distribution Masking Shock:** Discrete `[MASK]`/`<mask>` erasure creates unnatural inputs that can raise target logits rather than lower them (observed in XLM-RoBERTa negative logit drops).
- **IG Baseline & Completeness:** IG uses $M = 20$ steps from a PAD-token embedding baseline (`hindi_faithfulness.py`, `DEFAULT_N_STEPS = 20`), which is an artificial out-of-distribution point; full-dataset IG completeness residuals are not reported in the manuscript.

---

## 3. Verified Old Dataset / Cohort Reconciliation and Full Schema

### 3.1 What "Approximately 2,000 Rows" Means (`VERIFIED FROM CANONICAL OUTPUT`)
The raw expanded candidate pool (`data/final/COMPLETE_2000_ROW_RECONCILIATION.csv`) contains **exactly 2,000 rows**. A formal structural and linguistic audit (`audit_dataset_2000/`, `COMPLETE_2000_ROW_RECONCILIATION_REPORT.md`, `ADJUDICATION_LOG.csv`) reconciled those 2,000 rows into mutually exclusive, non-overlapping cohorts:

| Cohort / Dataset | Exact File Path | Pairs ($N$) | Category Breakdown | Authoritative Role |
|---|---|---:|---|---|
| **Complete 2,000-Row Pool** | `data/final/COMPLETE_2000_ROW_RECONCILIATION.csv` | **2,000** | 1,679 Primary + 278 Template + 12 Multiword + 31 Excluded | Master provenance ledger accounting for every candidate row. |
| **Primary Adjudicated Benchmark** | `data/final/PRIMARY_BENCHMARK_ADJUDICATED.csv` | **1,679** | `REALISTIC_SPELLING_ERROR`: **1,005** (59.86%)<br>`SYNONYM_SUBSTITUTION`: **362** (21.56%)<br>`VALID_WORD_CONTEXT`: **312** (18.58%) | **Canonical primary benchmark** for all main paper tables, figures, and hypothesis tests (`SHA-256: b769ccd8...`). |
| **Template Sensitivity Benchmark** | `data/final/TEMPLATE_SENSITIVITY_BENCHMARK.csv` | **1,957** | Spelling: **1,260**, Synonym: **385**, Context: **312** | Primary (1,679) + 278 controlled template variants to test syntactic frame invariance. Kept separate from primary tables. |
| **Auxiliary Multiword Probe** | `data/final/AUXILIARY_MULTIWORD_PROBE.csv` | **12** | Synonym: **8**, Context: **3**, Spelling: **1** | Isolated probe for multi-word targets / agreement / repeated-target edge cases. |
| **Excluded Candidate Rows** | (Tracked in `COMPLETE_2000_ROW_RECONCILIATION.csv`) | **31** | 16 strict duplicate pairs + 15 malformed/empty rows | Excluded from all experiments. |
| **Historical Pilot Benchmark** | `data/raw/hindi_lexical_sensitivity_cleaned.xlsx` | **200** | Context: **142**, Synonym: **38**, Spelling: **20** | **HISTORICAL RESULT**: Initial pilot (`199 accept`, `1 reject`), preserved in `results/runs/historical_pilot_200/`. |
| **New Scale-Up (5,000 / 3-Model / IndicBERTv2 / DAPT)** | *None in this repository* | N/A | N/A | **EXCLUDED — NEW SCALE-UP**. Never mix into this dashboard. |

- **Unique Content (`PRIMARY_BENCHMARK_ADJUDICATED.csv`):** $1,679$ rows, $1,669$ unique `original_sentence` values, $1,173$ unique `target_original` words.
- **Provenance & Adjudication (`VERIFIED FROM CANONICAL OUTPUT`):** All $1,679$ rows have `source_type = "team_authored"` and `source_reference = "team_authored"`. Columns `annotator_1`, `annotator_2`, and `adjudication` record `accept` for $1,673$ rows and `reject` for $6$ rows, while `final_status = "accept"` for all $1,679$ rows after edge-case resolution documented in `data/final/ADJUDICATION_LOG.csv` ($23$ formal adjudication entries).

### 3.2 Primary Benchmark Schema (`data/final/PRIMARY_BENCHMARK_ADJUDICATED.csv`, 18 Columns)

| Column | Dtype | Meaning | Verified Example (`HC_0001` / `HC_0005`) | Dashboard Relevance |
|---|---|---|---|---|
| `pair_id` | `object` (str) | Unique pair identifier (`HC_0001`–`HC_2000`) | `HC_0005` | Primary join key across all CSVs |
| `track` | `object` (str) | Perturbation category (`VALID_WORD_CONTEXT`, `SYNONYM_SUBSTITUTION`, `REALISTIC_SPELLING_ERROR`) | `REALISTIC_SPELLING_ERROR` | Track filter & group-by key |
| `original_sentence` | `object` (str) | Canonical Devanagari Hindi sentence ($S_{\text{orig}}$) | `मुझे पानी चाहिए।` | Pair Explorer display |
| `contrast_sentence` | `object` (str) | Perturbed Devanagari sentence ($S_{\text{cont}}$) | `मुझे पानि चाहिए।` | Pair Explorer display |
| `target_original` | `object` (str) | Target word in $S_{\text{orig}}$ ($w_o$) | `पानी` | Tokenization & alignment display |
| `target_contrast` | `object` (str) | Target word in $S_{\text{cont}}$ ($w_p$) | `पानि` | Tokenization & alignment display |
| `intended_meaning_hi` | `object` (str) | Hindi gloss of intended meaning | `राम और सीता एक साथ हैं` (`HC_0001`) | Tooltip / linguistic context |
| `intended_meaning_en` | `object` (str) | English gloss of intended meaning | `Ram and Sita are together.` (`HC_0001`) | English UI gloss |
| `grammatical_original` | `object` (str) | Grammaticality flag (`yes`/`no`) for $S_{\text{orig}}$ | `yes` | Metadata filter |
| `grammatical_contrast` | `object` (str) | Grammaticality flag (`yes`/`no`) for $S_{\text{cont}}$ | `no` | Metadata filter |
| `contrast_label` | `object` (str) | Fine-grained contrast subtype | `realistic_spelling_error` | Sub-track metadata |
| `notes` | `object` (str) | Linguistic annotator notes (Hindi/English) | `'और' संयोजक है...` | Detail drawer |
| `annotator_1` | `object` (str) | First annotator decision (`accept`/`reject`) | `accept` | Provenance audit view |
| `annotator_2` | `object` (str) | Second annotator decision (`accept`/`reject`) | `accept` | Provenance audit view |
| `adjudication` | `object` (str) | Adjudicator decision (`accept`/`reject`) | `accept` | Provenance audit view |
| `final_status` | `object` (str) | Final inclusion status (`accept`) | `accept` | Cohort verification |
| `source_type` | `object` (str) | Authoring origin (`team_authored`) | `team_authored` | Provenance badge |
| `source_reference` | `object` (str) | Source reference (`team_authored`) | `team_authored` | Provenance badge |

---

## 4. Verified Original Two-Model Setup (`VERIFIED FROM SOURCE CODE` & `run_metadata.json`)

| Property | Model 1: MuRIL | Model 2: XLM-RoBERTa |
|---|---|---|
| **HuggingFace ID** | `google/muril-base-cased` | `FacebookAI/xlm-roberta-base` |
| **Model Class** | `BertForMaskedLM` (BERT-base) | `XLMRobertaForMaskedLM` (RoBERTa-base) |
| **Parameters** | 237,755,045 (~238M) | 278,295,186 (~278M) |
| **Tokenizer Class** | `BertTokenizerFast` / `BertTokenizer` (WordPiece) | `XLMRobertaTokenizerFast` / `XLMRobertaTokenizer` (SentencePiece BPE) |
| **Vocabulary Size** | 197,285 | 250,002 |
| **Language Coverage** | 17 Indian languages + English | ~100 languages (CommonCrawl) |
| **Execution Mode** | Frozen pretrained weights, zero-shot `model.eval()` | Frozen pretrained weights, zero-shot `model.eval()` |
| **Device / Precision** | CUDA (`cuda`), `torch.float32`, batch size 32 (PLL) | CUDA (`cuda`), `torch.float32`, batch size 32 (PLL) |
| **Max Sequence Length** | Model max 512; observed dataset max $\le 47$ tokens | Model max 512; observed dataset max $\le 47$ tokens |
| **Comparison Rationale** | Indic-specialized WordPiece representation | Generalist multilingual BPE representation |

---

## 5. Project Structure / File Guide

- `data/final/` — **CANONICAL FROZEN DATASETS**: `PRIMARY_BENCHMARK_ADJUDICATED.csv` ($1,679$), `TEMPLATE_SENSITIVITY_BENCHMARK.csv` ($1,957$), `AUXILIARY_MULTIWORD_PROBE.csv` ($12$), `COMPLETE_2000_ROW_RECONCILIATION.csv` ($2,000$), `ADJUDICATION_LOG.csv` ($23$).
- `data/raw/` — **HISTORICAL PILOT INPUT**: `hindi_lexical_sensitivity_cleaned.xlsx` ($200$ rows).
- `results/runs/scaleup_rerun/` — **AUTHORITATIVE CANONICAL OUTPUTS** (`tokenization/`, `scoring/`, `stability/`, `faithfulness/`, `analysis/`, `dashboard_data/`, `figures/`, plus `template_sensitivity/` and `auxiliary_probe/`).
- `results/runs/scaleup_1679/` — Earlier 1,679 run superseded by `scaleup_rerun/`.
- `results/runs/historical_pilot_200/` — **HISTORICAL RESULT**: Preserved $N=200$ pilot outputs.
- `outputs/` — Mirror/working directory; verify against `results/runs/scaleup_rerun/` before trusting.
- `src/` — Core Python pipeline:
  - `src/data/validate.py`, `src/data/tokenization_experiment.py` (Stage 1–2)
  - `src/models/pll_scoring.py` (Stage 3)
  - `src/analysis/combined_analysis.py`, `src/analysis/generate_figures_6_7_8.py`, `src/analysis/dashboard_data.py` (Stage 4 & 8)
  - `src/explanations/hindi_explanations.py`, `src/explanations/baseline_and_explanations.py` (Stage 5 pilot / Component 1 English sentiment prototype—separate from MLM study)
  - `src/analysis/explanation_stability.py` (Stage 6 masked-target diagnostic)
  - `src/analysis/hindi_faithfulness.py` (Stage 7 visible-target stability + faithfulness interventions)
- `scripts/` — Orchestration (`execute_scaleup_rerun.py`, `build_excel_workbook.py`, `build_paper_documents.py`, `generate_claude_research_brief_pdf.py`).
- `notebooks/` — 7 modular stage notebooks (`01_`–`07_`) + `expanded_experimental_results.ipynb`.
- `dashboard/` — **EXISTING REACT/VITE PROTOTYPE**: Currently wired to `dashboard/public/data/` which contains the **HISTORICAL $N=200$ pilot** (`400` rows in `pair_level_master.csv`), **not** `results/runs/scaleup_rerun/dashboard_data/` ($3,358$ rows).
- `tests/` — Automated pytest suite (`test_dataset_validation.py`, `test_tokenization_experiment.py`, `test_pll_scoring.py`, `test_combined_analysis.py`, `test_explanation_stability.py`, `test_hindi_faithfulness.py`, `test_dashboard_data.py`, etc.).
- `final_research_paper (1).docx`, `final_research_paper_updated.docx`, `paper/research_paper.md`, `paper/research_paper.pdf` — Manuscript versions (submitted conference PDF `d- safee(1)` is external upload).

---

## 6. Full Research and Experiment Pipeline

```mermaid
flowchart TD
    A["2,000 Raw Candidate Rows (COMPLETE_2000_ROW_RECONCILIATION.csv)"] --> B["Stage 1: Audit & Freeze -> PRIMARY_BENCHMARK_ADJUDICATED.csv (N=1,679)"]
    B --> C["Stage 2: NFC Normalization & Subword Tokenization (tokenization_experiment.py)"]
    C --> D["Stage 3: Token-by-Token PLL & MeanLogP Scoring (pll_scoring.py)"]
    D --> E["Stage 4: Descriptive Stats, Cross-Model & Correlations (combined_analysis.py)"]
    B -->|"REALISTIC_SPELLING_ERROR (N=1,005)"| F["Stage 5/6/7: Layer-11 Attention & IG (M=20, PAD baseline)"]
    F --> G["Visible-Target Stability (explanation_stability / hindi_faithfulness.py)"]
    F --> H["Context Erasure Faithfulness (f = 10%, 20%, 30%; N=2,010 sentences)"]
    G --> I["RQ5: Stability-Faithfulness Correlation (stability_faithfulness_relationship.csv)"]
    H --> I
    E --> J["Dashboard Export & Figures (results/runs/scaleup_rerun/dashboard_data/ & figures/)"]
    I --> J
```

---

## 7. Tokenization, PLL, Explanation Methods, Stability, Faithfulness, and Statistical Methodology

1. **Tokenization (`src/data/tokenization_experiment.py`):** Applies `unicodedata.normalize("NFC", ...)`, locates character span of $w_o$ and $w_p$, maps to overlapping subword tokens (`return_offsets_mapping=True`). Metrics: $T(w)$ (target subword count), $\Delta T = T(w_p) - T(w_o)$, sentence token delta, and **single-subword coverage** ($\%\text{ where } T(w)=1$). Strict single-subword subset requires $T(w_o)=1 \land T(w_p)=1$ ($N=52$ XLM-R, $N=197$ MuRIL).
2. **PLL Scoring (`src/models/pll_scoring.py`):** Masks each non-special token $x_i$ one by one and sums $\log P(x_i \mid x_{\setminus i})$. Length-normalizes to $\text{MeanLogP}(x) = \text{PLL}(x)/n$. Contrast score difference: $\Delta S = \Delta \text{MeanLogP} = \text{MeanLogP}(x_p) - \text{MeanLogP}(x_o)$. Negative $\Delta S$ means the contrast sentence is less predictable to the model. **Note:** `scoring_summary.csv` `orig_preferred_rate` uses `delta_pll_sum < 0` ($85.27\%$ for XLM-R Spelling), whereas `descriptive_statistics.csv` `delta_meanlp_n_negative` gives $768/1,005 = 76.42\%$. Keep `delta_pll_sum` and `delta_mean_log_prob` strictly distinct.
3. **Explanation Methods (`src/analysis/hindi_faithfulness.py`):**
   - **Attention:** Layer-11 (final layer) self-attention weights averaged across all 12 heads, measuring attention from target-token query positions to non-target, non-special context tokens.
   - **Integrated Gradients (IG):** `captum.attr.LayerIntegratedGradients` with `DEFAULT_N_STEPS = 20` and PAD-token embedding baseline, attributing the scalar target-span logit objective.
4. **Explanation Stability (`src/analysis/hindi_faithfulness.py`):**
   - *Masked-Target Artifact (Stage 6):* Masking the target in both $S_{\text{orig}}$ and $S_{\text{cont}}$ removes the spelling difference, yielding trivial $\rho = 1.0, \cos = 1.0$.
   - *Visible-Target Protocol (Stage 7, Canonical):* Keeps $w_o$ and $w_p$ unmasked, aligns shared context tokens by region (`align_context_tokens_by_region`), and computes **Spearman rank correlation ($\rho$)** and **Cosine similarity ($\cos$)** across aligned context importance vectors.
5. **Explanation Faithfulness (`src/analysis/hindi_faithfulness.py`):** Target word stays visible; its score is $s(x,w) = \frac{1}{|I_w|} \sum_{i \in I_w} z_i(x)$ (mean unnormalized target-subword logit). Context tokens are masked at fractions $f \in \{0.10, 0.20, 0.30\}$ ($k = \lceil f \cdot |C| \rceil$?—actually verified `k_tokens_mean` is `1.00, 1.43, 2.26` for XLM-R and `1.00, 1.31, 2.09` for MuRIL) under `top_k`, `bottom_k`, and `random_k` (averaged over random trials). Logit drop: $D = s(x,w) - s(x_{\text{masked}}, w)$ (`s0_logit - int_logit`, line 498). Faithfulness gap: $G = D_{\text{top}} - D_{\text{bottom}}$. Win rate vs. bottom = share of sentences with $D_{\text{top}} > D_{\text{bottom}}$; win rate vs. random = share with $D_{\text{top}} > D_{\text{random}}$.
6. **Statistics (`combined_analysis.py`, `stability_faithfulness_relationship.csv`):** Spearman rank correlation, Pearson linear correlation, Wilcoxon signed-rank tests, Cohen's $d_z$, Benjamini–Hochberg FDR (`correlation_results.csv`), and Fisher-$z$ / bootstrap 95% CIs.

---

## 8. Detailed Actual Results and Numerical Tables (`VERIFIED FROM CANONICAL OUTPUT`)

### Table 1 (Paper `TABLE II`): Single-Subword Coverage for Spelling Pairs ($N = 1,005$)
*Source: `results/runs/scaleup_rerun/dashboard_data/tokenization_summary.csv` & `tokenization/tokenization_results.csv`*

| Model | Original Coverage (95% Wilson CI) | Perturbed Coverage (95% Wilson CI) | Change (pp) | Mean Subwords (Orig $\to$ Pert) |
|---|---|---|---|---|
| **MuRIL** | **91.7%** ($922/1,005$; `[89.9%, 93.3%]`) | **20.1%** ($202/1,005$; `[17.7%, 22.7%]`) | **−71.6 pp** | $1.12 \to 2.25$ ($+1.13$) |
| **XLM-RoBERTa** | **62.3%** ($626/1,005$; `[59.3%, 65.2%]`) | **6.4%** ($64/1,005$; `[5.0%, 8.1%]`) | **−55.9 pp** | $1.63 \to 2.67$ ($+1.04$) |

### Table 2 (Paper `TABLE III`): Mean $\Delta S$ ($\Delta \text{MeanLogP}$) by Model and Pair Category ($N = 1,679$)
*Source: `results/runs/scaleup_rerun/dashboard_data/scoring_summary.csv` & `scoring/pll_scoring_results.csv`*

| Model | Category | $N$ | Mean $\Delta S$ (95% t-CI) | $\Delta\text{PLL}_{\text{sum}}$ | Orig Pref ($\Delta\text{MeanLogP}<0$) | Orig Pref ($\Delta\text{PLL}<0$) |
|---|---|---:|---|---:|---:|---:|
| **XLM-RoBERTa** | Valid-word context | 312 | **−1.0831** `[−1.2190, −0.9473]` | −8.7187 | 82.7% (`258/312`) | 85.6% (`267/312`) |
| **XLM-RoBERTa** | Synonym substitution | 362 | **−0.0098** `[−0.1143, +0.0947]` | −0.3040 | 50.6% (`183/362`) | 53.0% (`192/362`) |
| **XLM-RoBERTa** | Spelling error | 1,005 | **−0.8864** `[−0.9664, −0.8064]` | −10.2231 | 76.4% (`768/1,005`) | 85.3% (`857/1,005`) |
| **MuRIL** | Valid-word context | 312 | **−1.8470** `[−2.0025, −1.6914]` | −12.9546 | 94.2% (`294/312`) | 92.3% (`288/312`) |
| **MuRIL** | Synonym substitution | 362 | **−0.1787** `[−0.2671, −0.0904]` | −1.1435 | 58.8% (`213/362`) | 59.4% (`215/362`) |
| **MuRIL** | Spelling error | 1,005 | **−1.2045** `[−1.2882, −1.1208]` | −12.0761 | 83.2% (`836/1,005`) | 91.0% (`914/1,005`) |

- **Cross-Model Concordance (`analysis/model_comparison.csv`):** Overall directional agreement $= 73.67\%$, Spearman $r_s = +0.5496$ ($p < 10^{-15}$, 95% CI `[0.5153, 0.5821]`, $N=1,679$). Spelling error agreement $= 75.12\%$, $r_s = +0.5513$ ($N=1,005$). *(Note: manuscript `IV.C` states `83.2%` in cases with misspellings, which is MuRIL's `orig_preferred` rate `836/1,005`, whereas cross-model agreement in `model_comparison.csv` is `75.12%`!)*

### Table 3 (Paper `TABLE IV`): Pooled & Strict Explanation Stability ($N = 1,005$ Spelling Pairs)
*Source: `results/runs/scaleup_rerun/dashboard_data/stability_summary.csv` & `stability_faithfulness_relationship.csv`*

| Model | Method | Pooled Mean $\rho$ (95% CI) | Pooled Mean $\cos$ (95% CI) | Strict Single-Subword ($N$) | Strict Mean $\rho$ / $\cos$ |
|---|---|---|---|:---:|---|
| **XLM-RoBERTa** | Attention | **0.6258** `[0.6041, 0.6475]` | **0.9353** `[0.9314, 0.9391]` | 52 | 0.6306 / 0.9349 |
| **XLM-RoBERTa** | IG ($M=20$) | **0.3319** `[0.3072, 0.3565]` | **0.8890** `[0.8829, 0.8952]` | 52 | 0.4210 / 0.9026 |
| **MuRIL** | Attention | **0.8027** `[0.7878, 0.8176]` | **0.9518** `[0.9483, 0.9553]` | 197 | 0.8053 / 0.9725 |
| **MuRIL** | IG ($M=20$) | **0.2560** `[0.2274, 0.2846]` | **0.9818** `[0.9807, 0.9828]` | 197 | 0.3471 / 0.9868 |

### Table 4 (Paper `TABLE V`): Faithfulness Intervention Summary ($N = 2,010$ Sentences/Fraction)
*Source: `results/runs/scaleup_rerun/dashboard_data/faithfulness_summary.csv` (`all_scorable`)*

| Model | Method | $f=0.10$ Gap / Win% | $f=0.20$ Gap / Win% | $f=0.30$ Gap / Win% | 3-Frac Avg Gap | 3-Frac Avg Win vs Bottom | 3-Frac Avg Win vs Random |
|---|---|---|---|---|---:|---:|---:|
| **XLM-RoBERTa** | Attention | $+2.44$ / $63.5\%$ | $+2.80$ / $65.8\%$ | $+3.81$ / $67.5\%$ | **+3.02** | **65.6%** | **55.3%** |
| **XLM-RoBERTa** | IG | $+1.98$ / $59.8\%$ | $+2.25$ / $62.2\%$ | $+3.40$ / $65.1\%$ | **+2.54** | **62.4%** | **52.2%** |
| **MuRIL** | Attention | $-2.02$ / $33.9\%$ | $-2.32$ / $35.4\%$ | $+0.40$ / $49.6\%$ | **−1.31** | **39.6%** | **33.9%** |
| **MuRIL** | IG | $-0.30$ / $49.9\%$ | $-0.51$ / $49.4\%$ | $-1.08$ / $46.7\%$ | **−0.63** | **48.7%** | **40.2%** |

### Table 5 (Paper `TABLE VI`): Stability–Faithfulness Correlations ($f = 0.20$)
*Source: `results/runs/scaleup_rerun/dashboard_data/stability_faithfulness_relationship.csv`*

| Model | Method | Cohort | $N$ | Spearman $\rho$ | $p$-value ($\rho$) | Pearson $r$ | $p$-value ($r$) |
|---|---|---|---:|---:|---:|---:|---:|
| **XLM-RoBERTa** | Attention | Pooled | 1,005 | **+0.0711** | **0.0241** | +0.0701 | 0.0262 |
| **XLM-RoBERTa** | IG | Pooled | 1,005 | **+0.0705** | **0.0255** | +0.0563 | 0.0745 |
| **MuRIL** | Attention | Pooled | 1,005 | **−0.0714** | **0.0235** | −0.0893 | 0.0046 |
| **MuRIL** | IG | Pooled | 1,005 | **+0.0218** | **0.4902** | +0.0146 | 0.6434 |
| **MuRIL** | Attention | Strict Single-Subword | 197 | **−0.1924** | **0.0067** | −0.1129 | 0.1141 |
| **XLM-RoBERTa** | Attention | Strict Single-Subword | 52 | +0.2472 | 0.0773 | **+0.2949** | **0.0338** |

---

## 9. Complete Inventory and Explanation of Important Figures / Diagrams

In the submitted manuscript `d- safee(1)`, there are **6 tables** (`TABLE 1`, `TABLE II`–`TABLE VI`) and **5 figures** (`Fig. 1`–`Fig. 5`), while `results/runs/scaleup_rerun/figures/` contains **8 high-resolution PNGs** (`fig1`–`fig8`):

| Manuscript Item | PDF Page | Source Asset / Script | Status & Issues |
|---|---|---|---|
| **Fig. 1** (D-SAFE Architecture) | p. 3 | `extracted_docx_images/` (`image1.png`) | Clean diagram, but top box says `2000 Hindi sentence pairs` instead of clarifying `1,679 primary (from 2,000 raw)`. |
| **Fig. 2** (Segmentation Schematic) | p. 4 | `word/media/image2.png` | **PLACEHOLDER**: Abstract colored circles, zero Devanagari text. Must be replaced with real tokenizer outputs from `tokenization_results.csv`. |
| **Fig. 3** (Stability vs. Faithfulness) | p. 5 | `scaleup_rerun/figures/fig8_stability_vs_faithfulness.png` (`generate_figures_6_7_8.py`) | **DISCREPANCY (Code Bug)**: Legend prints `r_s = -0.067, p = 0.033` for MuRIL Attention due to no-ties Spearman formula in `_spearman_rho()` (`scipy.stats.spearmanr` gives `-0.0714, p = 0.0235`). Also appears *before* Fig. 4 & 5. |
| **Fig. 4** (Pooled Explanation Stability) | p. 6 | `scaleup_rerun/figures/fig6_explanation_stability.png` (`generate_figures_6_7_8.py`) | **VERIFIED**: Matches `stability_summary.csv` (`0.626, 0.332, 0.803, 0.256`; cosine `0.935, 0.889, 0.952, 0.982`). |
| **Fig. 5** (Faithfulness Interventions) | p. 6 | `scaleup_rerun/figures/fig7_faithfulness_interventions.png` (`generate_figures_6_7_8.py`) | **INCOMPLETE**: Plots `top-k` vs `bottom-k` gap and win rate accurately, but omits `random-k` baseline. |
| **Unused Scaleup Figs (`fig1`–`fig5`)** | Not in `d- safee(1)` | `scaleup_rerun/figures/fig1..fig5.png` (`combined_analysis.py`) | Available in repo for dashboard: `fig1_delta_meanlp_by_track.png`, `fig2_token_delta_vs_meanlp.png`, `fig3_target_token_delta_vs_meanlp.png`, `fig4_model_comparison_scatter.png`, `fig5_direction_agreement.png`. |

---

## 10. Manuscript Section-by-Section Breakdown (`d- safee(1)`)

- **Title & Frontmatter (p. 1):** 6 authors (KIET, Ghaziabad); IEEE 2-column format; missing space after `1st`, `2nd`, etc.
- **Abstract & I. Introduction (pp. 1–2):** States $N=1,679$ benchmark, 5 RQs, 4 contributions, and promises a `Limitations` section (which is missing later). Uses informal `"don't"`.
- **II. Related Work (pp. 2–3):** `TABLE 1` (Arabic `1`, author-year cites, cites `Kakwani et al., 2020` which is missing from References). Missing spaces (`tokenizer.compared`, `probability.Pseudo-log-likelihood`, `[1].They`), grammar error (`do not retraining`).
- **III. Methodology (pp. 3–4):** `III.A` Dataset (omits authoring provenance), `III.B` Models (`Eq. 1`), `III.C` PLL (`Eq. 2–4`, `Fig. 1`), `III.D` Explanation Method (Layer-11 Attn, IG $M=20$ PAD baseline), `III.E` Visible-Target Scoring (`Eq. 5`), `III.F` Faithfulness (`Eq. 6–7`, mentions `random-k`), `III.G` Stability (visible-target protocol).
- **IV. Results (pp. 4–6):** `TABLE II` (p. 4), `IV.A` Subword Fragmentation, `IV.B` Illustrative Example (`Fig. 2` placeholder + orphaned `TABLE III` footnote), `IV.C` PLL (garbled prose swapping valid-word and synonym values), `TABLE III–VI` (p. 5, grids orphaned at bottom), `IV.D` Stability (`"translations"` typo), `IV.E` Faithfulness (missing `random-k`, `XLM-RoBERTA` caps), `IV.F` Stability–Faithfulness (`Fig. 3` with `-0.067` bug), **duplicate `IV.F` Visualising Stability and Faithfulness** (p. 6, stale `0.658 / 0.745` cosine values).
- **V. Discussion and Future Work (p. 6) & VI. Conclusion (p. 7):** Repeats numbers without explaining *why* MuRIL Attention is stable yet unfaithful; lacks `Limitations` section and practitioner guidance.
- **VII. Acknowledgment & VIII. References (p. 7):** 20 references (`[1]`–`[20]`); `[17]`–`[20]` are uncited in body text; `Kakwani et al., 2020` is missing; incomplete venues/pages in `[4],[11],[13],[14],[17],[18]`.

---

## 11. Code / Data / Result / Table / Figure Traceability Matrix

| RQ | Experiment | Dataset Cohort | Script | Canonical Output File | Manuscript Table / Fig |
|---|---|---|---|---|---|
| **RQ1** | Subword Tokenization | `PRIMARY_BENCHMARK_ADJUDICATED.csv` ($N=1,005$ spelling / $1,679$ total) | `src/data/tokenization_experiment.py` | `scaleup_rerun/tokenization/tokenization_results.csv`, `dashboard_data/tokenization_summary.csv` | `TABLE II` |
| **RQ2** | PLL & MeanLogP Scoring | `PRIMARY_BENCHMARK_ADJUDICATED.csv` ($N=1,679$) | `src/models/pll_scoring.py` | `scaleup_rerun/scoring/pll_scoring_results.csv`, `dashboard_data/scoring_summary.csv` | `TABLE III`, (`fig1`–`fig3` in repo) |
| **RQ3** | Cross-Model Concordance | `PRIMARY_BENCHMARK_ADJUDICATED.csv` ($N=1,679$) | `src/analysis/combined_analysis.py` | `scaleup_rerun/analysis/model_comparison.csv` | `IV.C` prose, (`fig4`–`fig5` in repo) |
| **RQ4** | Visible-Target Stability | Spelling track ($N=1,005$; strict $52$/$197$) | `src/analysis/hindi_faithfulness.py` | `scaleup_rerun/stability/stability_pair_level.csv`, `dashboard_data/stability_summary.csv` | `TABLE IV`, `Fig. 4` (`fig6`) |
| **RQ4** | Context Erasure Faithfulness | Spelling track ($N=2,010$ sentences $\times 3$ fracs) | `src/analysis/hindi_faithfulness.py` | `scaleup_rerun/faithfulness/faithfulness_pair_level.csv`, `dashboard_data/faithfulness_summary.csv` | `TABLE V`, `Fig. 5` (`fig7`) |
| **RQ5** | Stability–Faithfulness Corr. | Spelling track ($N=1,005$ at $f=0.20$) | `src/analysis/hindi_faithfulness.py` | `scaleup_rerun/dashboard_data/stability_faithfulness_relationship.csv` | `TABLE VI`, `Fig. 3` (`fig8`) |

---

## 12. Canonical-versus-Historical Output Register

- **CANONICAL (`results/runs/scaleup_rerun/`):** Primary $N=1,679$ benchmark, $1,005$ spelling explainability cohort, $N=1,957$ template sensitivity, $N=12$ multiword probe.
- **HISTORICAL (`results/runs/historical_pilot_200/`, `dashboard/public/data/`):** Obsolete $N=200$ pilot ($142$ context, $38$ synonym, $20$ spelling). **Warning:** The existing React app in `dashboard/` currently reads from `dashboard/public/data/`, which is the **200-pair pilot**, NOT `scaleup_rerun/dashboard_data/`.
- **COMPONENT 1 PROTOTYPE (`src/explanations/baseline_and_explanations.py`):** English `SequenceClassification` sentiment/IG completeness prototype—separate from the Devanagari MLM benchmark.
- **EXCLUDED — NEW SCALE-UP:** Any 5,000-pair, 3-model, IndicBERTv2, or Hindi DAPT work (none exists in this repository).

---

## 13. Discrepancies, Missing Evidence, Bugs, and Limitations Register

1. **DISCREPANCY (`generate_figures_6_7_8.py` L41–42 vs. `TABLE VI`):** `_spearman_rho()` uses the no-ties formula `1 - 6*d^2/(n*(n^2-1))`, producing `-0.067 (p=0.033)` in `fig8` (`Fig. 3`) instead of tie-corrected `-0.0714 (p=0.0235)`.
2. **DISCREPANCY (`d- safee(1)` p. 6 vs. `stability_summary.csv`):** Page 6 prose reports Attention cosine similarity as `0.658 / 0.745`; canonical value is `0.9353 / 0.9518`.
3. **DISCREPANCY (`d- safee(1)` p. 4 `IV.C` vs. `scoring_summary.csv`):** Text swaps valid-word (`-1.0831 / -1.8470`) and synonym (`-0.0098 / -0.1787`) descriptions, and conflates MuRIL's `83.2%` preference rate with cross-model agreement (`75.12%`).
4. **DISCREPANCY (`scoring_summary.csv` vs. `descriptive_statistics.csv`):** `scoring_summary.csv` `orig_preferred_rate` (`85.27%`) is `delta_pll_sum < 0`, whereas `MeanLogP < 0` is `76.42%`.
5. **DISCREPANCY (`dashboard/public/data/`):** Existing dashboard prototype serves the $N=200$ historical pilot rather than `scaleup_rerun/dashboard_data/` ($N=1,679$).
6. **MISSING IN MANUSCRIPT:** `Limitations` section, `random-k` results in `TABLE V`/`Fig. 5`, 95% CIs in `TABLE II`–`VI`, Devanagari examples, real `Fig. 2` tokenizer splits, dataset authoring provenance, mechanistic explanation for MuRIL vs. XLM-R, and `Kakwani et al., 2020` reference.
7. **MISSING IN REPO:** Full-dataset IG completeness residual distribution for the $1,005$ MLM pairs (code has `DEFAULT_N_STEPS = 20`, no completeness summary CSV saved in `scaleup_rerun/stability/` or `faithfulness/`).

---

## 14. Evidence-Based Future Dashboard Requirements and Data Mapping

The future dashboard should update/rebuild on top of **`results/runs/scaleup_rerun/dashboard_data/`** (replacing the stale 200-pair files in `dashboard/public/data/`):

1. **Overview & Provenance View:** Show $2,000 \to 1,679$ primary / $1,957$ template / $12$ multiword / $31$ excluded reconciliation (`data/final/COMPLETE_2000_ROW_RECONCILIATION.csv`, `dataset_tracks.csv`).
2. **Dataset & Pair Explorer:** Interactive searchable table of `PRIMARY_BENCHMARK_ADJUDICATED.csv` ($1,679$ pairs) showing Devanagari `original_sentence`, `contrast_sentence`, `target_original`, `target_contrast`, English/Hindi glosses, and `tokenization_results.csv` subword splits.
3. **Tokenization & Fragmentation View:** MuRIL vs. XLM-R single-subword coverage ($91.7\% \to 20.1\%$ vs. $62.3\% \to 6.4\%$) with 95% Wilson CIs (`tokenization_summary.csv`, `tokenization_results.csv`).
4. **PLL Scoring & Cross-Model Concordance View:** $\Delta \text{MeanLogP}$ by track (`scoring_summary.csv`, `descriptive_statistics.csv`) and MuRIL vs. XLM-R scatter/agreement (`model_comparison.csv`, `combined_pair_level_results.csv`). Keep $\Delta\text{PLL}_{\text{sum}}$ and $\Delta\text{MeanLogP}$ separate.
5. **Explanation Stability View:** Attention vs. IG rank $\rho$ and cosine similarity, explicitly toggling **Pooled ($N=1,005$)** vs. **Strict Single-Subword ($N=52/197$)** and contrasting against the **Masked-Target Artifact ($\rho=1.0$)** (`stability_summary.csv`).
6. **Faithfulness & Random-k Erasure View:** Erasure curves across $f \in \{0.10, 0.20, 0.30\}$ comparing `top_k`, `bottom_k`, and **`random_k`** (`faithfulness_summary.csv`), plus win rates vs. bottom and vs. random.
7. **RQ5 Decoupling & Statistics View:** Interactive scatter of `visible_target_stability_rho` vs. `mean_faithfulness_gap_f20` (`stability_faithfulness_relationship.csv`, $N=1,005$) using **tie-corrected `scipy.stats.spearmanr`** ($\rho = -0.0714, p = 0.0235$) and `correlation_results.csv` (64 tests with BH-FDR flags).

---

## 15. Preservation Rules and Practical Next-Phase Dashboard Plan

- **Preservation:** Never overwrite `data/final/`, `results/runs/scaleup_rerun/`, `results/runs/historical_pilot_200/`, or original manuscripts.
- **Next-Phase Plan:**
  1. Fix `_spearman_rho` in `generate_figures_6_7_8.py` (when authorized) or compute tie-corrected Spearman in the dashboard data pipeline.
  2. Export/copy `results/runs/scaleup_rerun/dashboard_data/` + `PRIMARY_BENCHMARK_ADJUDICATED.csv` + `tokenization_results.csv` slice into `dashboard/public/data/` (replacing the stale 200-pair pilot data).
  3. Update existing React components in `dashboard/src/components/` (`DatasetExplorer.tsx`, `TokenizationScoring.tsx`, `ExplanationStability.tsx`, `FaithfulnessLab.tsx`, `FindingsLimitations.tsx`) to render all $1,679$ pairs, `random-k` baselines, 95% CIs, and real Devanagari tokenization splits.

---

## 16. New ChatGPT Session Brief (Copy-Ready Handoff)

```text
PROJECT: Beyond Tokenization: Spelling Perturbations, Explanation Stability and Faithfulness in Devanagari (D-SAFE)
SCOPE: OLD PROJECT ONLY — 2 models (google/muril-base-cased, FacebookAI/xlm-roberta-base) on the N=1,679 Primary Adjudicated Benchmark (reconciled from 2,000 candidate rows: 1,005 spelling, 362 synonym, 312 valid-word context; plus 1,957 template, 12 multiword, 31 excluded, and 200 historical pilot).
EXCLUDED: Any 5,000-pair, 3-model, IndicBERTv2, or DAPT work is EXCLUDED and must NOT be mixed in.

CANONICAL FILES:
- Dataset: data/final/PRIMARY_BENCHMARK_ADJUDICATED.csv (N=1,679)
- Canonical Results: results/runs/scaleup_rerun/ (tokenization/, scoring/, stability/, faithfulness/, analysis/, dashboard_data/, figures/)
- Note: dashboard/public/data/ currently holds the OBSOLETE N=200 pilot and must be updated from results/runs/scaleup_rerun/dashboard_data/.

KEY VERIFIED FINDINGS & CAVEATS:
- Tokenization (N=1,005 spelling): MuRIL single-subword drops 91.7% -> 20.1% (-71.6 pp); XLM-R drops 62.3% -> 6.4% (-55.9 pp).
- Stability (Visible-Target, N=1,005): MuRIL Attn rho=0.8027 (cos=0.9518), IG rho=0.2560 (cos=0.9818); XLM-R Attn rho=0.6258 (cos=0.9353), IG rho=0.3319 (cos=0.8890).
- Faithfulness (N=2,010 sentences, 3-frac avg): XLM-R Attn Gap=+3.02 (65.6% win vs bottom, 55.3% vs random); MuRIL Attn Gap=-1.31 (39.6% win vs bottom, 33.9% vs random).
- RQ5 Decoupling (N=1,005, tie-corrected Spearman): MuRIL Attn rho=-0.0714 (p=0.0235; strict N=197 rho=-0.1924, p=0.0067); XLM-R Attn rho=+0.0711 (p=0.0241). Stability does NOT imply faithfulness.
- Known Bug in Old Code: generate_figures_6_7_8.py uses a no-ties Spearman formula giving -0.067 instead of -0.0714.
```
