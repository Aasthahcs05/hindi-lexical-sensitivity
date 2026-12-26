# D-SAFE: Devanagari Hindi Lexical Sensitivity, Explanation Stability, and Faithfulness

## 1. Project Overview
This repository implements **D-SAFE** (*"Beyond Tokenization: Spelling Perturbations, Explanation Stability and Faithfulness in Devanagari"*), an empirical NLP and Explainable AI (XAI) research platform investigating how Devanagari Hindi lexical contrasts, synonym substitutions, and realistic spelling perturbations affect:
- **Subword Tokenization & Fragmentation** (`google/muril-base-cased` WordPiece vs. `FacebookAI/xlm-roberta-base` SentencePiece BPE)
- **Masked Language Model Predictability** (length-normalized Pseudo-Log-Likelihood, $\text{MeanLogP}$)
- **Explanation Stability** (Layer-11 Self-Attention & Layer Integrated Gradients under the Visible-Target Protocol)
- **Explanation Faithfulness** (discrete context erasure across $10\%, 20\%, 30\%$ budgets: `top-k`, `bottom-k`, and `random-k`)
- **Stability–Faithfulness Decoupling** ($|\rho| < 0.08$ across $N = 1,005$ spelling pairs; strict single-subword MuRIL Attention $\rho = -0.1924, p = 0.0067$)

## 2. Final Architecture & Five Dashboard Pages
The application consists of a **FastAPI** backend (`backend/`) serving canonical outputs + live zero-shot inference and a **React + TypeScript + Plotly.js** frontend (`dashboard/`) served via Nginx:
1. **Project Overview:** Research motivation, two-model setup, 2,000 $\to$ 1,679 cohort reconciliation, and core findings.
2. **Dataset & Perturbations:** Searchable, filterable, sortable, and paginated explorer for all $1,679$ Primary Adjudicated pairs with Devanagari target highlighting.
3. **Tokenization & Model Analysis:** Interactive Plotly reconstructions of `fig1`–`fig5`, 95% Wilson & t-CIs, and real Devanagari subword fragmentation examples.
4. **Explainability & Research Results:** Interactive Plotly reconstructions of `fig6`–`fig8` (including `random-k` faithfulness and tie-corrected Spearman $\rho = -0.0714, p = 0.0235$), pooled vs. strict subset toggle, and limitations.
5. **Live Experiment Lab:** Enter any custom Hindi sentence or original/modified pair, run zero-shot MuRIL / XLM-RoBERTa tokenization, PLL scoring, Attention & Integrated Gradients heatmaps, live stability, and erasure faithfulness, and export results as JSON.

## 3. Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Plotly.js (`plotly.js-dist-min`), Lucide Icons, Noto Sans Devanagari typography, Light/Dark theme.
- **Backend:** FastAPI, Uvicorn, Pydantic v2, PyTorch, HuggingFace Transformers, Captum, SciPy, Pandas.
- **Deployment:** Docker, Docker Compose, Nginx reverse proxy (`/api/` $\to$ `backend:8000`).

## 4. Repository Map

| Component | Canonical Path | Description |
|---|---|---|
| **Published Research & Final Manuscript** | `research_paper/` | Submitted Typst source (`refined/research_paper_refined.typ`), final PDF/DOCX/MD, BibTeX (`references.bib`), 13-sheet Excel workbook (`expanded_experimental_results.xlsx`), and publication figures |
| **Canonical Primary Benchmark ($N=1,679$)** | `data/final/PRIMARY_BENCHMARK_ADJUDICATED.csv` | Frozen primary dataset: `1,005` spelling-error, `362` synonym-substitution, and `312` valid-word context pairs (`COMPLETE_2000_ROW_RECONCILIATION.csv` documents `2,000 -> 1,969 -> 1,679` filtering) |
| **Supplementary Benchmarks** | `data/final/TEMPLATE_SENSITIVITY_BENCHMARK.csv`, `data/final/AUXILIARY_MULTIWORD_PROBE.csv` | Separate secondary cohorts: $N=1,957$ template-sensitivity set (`1,679 + 278` template variants) and $N=12$ auxiliary multiword agreement probe |
| **Canonical Experiment Results** | `results/runs/scaleup_rerun/` | Authoritative outputs, `dashboard_data/`, figures (`fig1`–`fig8`), and archival comparison manifest (`SCALEUP_1679_PROVENANCE_AND_COMPARISON.md`) |
| **Historical Pilot ($N=200$)** | `results/runs/historical_pilot_200/`, `data/raw/hindi_lexical_sensitivity_cleaned.xlsx` | Preserved initial 200-pair pilot archive (kept separate from the primary $N=1,679$ benchmark) |
| **Core Research Implementation** | `src/` | Pipeline modules: `data/` (validation, tokenization), `models/` (PLL scoring), `explanations/` (Attention/IG), `analysis/` (stability, faithfulness, Stage 8) |
| **Notebooks & Build Scripts** | `notebooks/`, `scripts/` | Stage notebooks (`01`–`07`, `expanded_experimental_results.ipynb`) and canonical execution/build scripts (`execute_scaleup_rerun.py`, `build_excel_workbook.py`, `build_paper_documents.py`) |
| **Dashboard & Deployment** | `dashboard/`, `backend/`, `docker-compose.yml` | 5-page React/Plotly frontend, FastAPI backend, and Nginx reverse-proxy Docker setup |
| **Provenance & Verification Docs** | `RESULTS_SOURCE_OF_TRUTH.md`, `FINAL_DATASET_FREEZE_REPORT.md`, `FINAL_SCALEUP_RECONCILIATION_REPORT.md` | Authoritative metric mapping, dataset freeze audit, and scale-up reconciliation |

## 5. Reproducibility & Tests
1. Install Python dependencies (Python 3.12+ recommended):
   ```bash
   pip install -r requirements.txt -r requirements-dev.txt
   ```
2. Run the automated test suite (`133` unit and integration tests):
   ```bash
   python -m pytest -q
   ```
3. To re-run Stage 8 dashboard data preparation into a temporary or custom directory without overwriting canonical outputs:
   ```bash
   python -c "from src.analysis.dashboard_data import run_stage8_dashboard_data_preparation; print(run_stage8_dashboard_data_preparation(dashboard_dir='/tmp/dsafe_stage8'))"
   ```

## 6. Docker Setup & Startup Instructions
1. Copy environment template if needed:
   ```bash
   cp .env.example .env
   ```
   Set `HF_CACHE_DIR` in `.env` to your local HuggingFace cache directory (default `~/.cache/huggingface`) so cached `google/muril-base-cased` and `FacebookAI/xlm-roberta-base` weights are reused without re-downloading.
2. Build and start the stack:
   ```bash
   docker compose up -d --build
   ```
3. Subsequent starts:
   ```bash
   docker compose up -d
   ```
4. **Access URLs & Ports:**
   - **Dashboard Frontend:** `http://localhost:3000`
   - **FastAPI Backend & OpenAPI Docs:** `http://localhost:8000/docs`
   - **Health Check:** `http://localhost:8000/api/health`

## 7. Local Development (Without Docker)
- **Backend:**
  ```bash
  uvicorn backend.main:app --host 0.0.0.0 --port 8000
  ```
- **Frontend:**
  ```bash
  cd dashboard
  npm install
  npm run dev
  ```

## 8. Live Experimentation & Resource Notes
- **Zero-Shot Only:** Live Experiment Lab runs inference on frozen pretrained models; it never trains or modifies benchmark CSVs.
- **Memory Management (16 GB RAM):** Models are loaded lazily on demand and cached via `MAX_CACHED_MODELS` (default `2`; set `MAX_CACHED_MODELS=1` on tighter RAM).
- **Known Limitations:** CPU Integrated Gradients with `ig_steps=20` can take 5–15 seconds per sentence; discrete masking creates out-of-distribution inputs; results from live inputs are exploratory and separate from the $N=1,679$ benchmark.
