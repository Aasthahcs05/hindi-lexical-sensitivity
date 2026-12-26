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

## 4. Directory Structure
- `data/final/` — Canonical frozen datasets (`PRIMARY_BENCHMARK_ADJUDICATED.csv` $N=1,679$, `TEMPLATE_SENSITIVITY_BENCHMARK.csv` $N=1,957$, `AUXILIARY_MULTIWORD_PROBE.csv` $N=12$, `COMPLETE_2000_ROW_RECONCILIATION.csv` $N=2,000$).
- `results/runs/scaleup_rerun/` — Canonical experiment outputs, statistical tables, `dashboard_data/`, and publication figures.
- `results/runs/historical_pilot_200/` — Preserved $N=200$ historical pilot archive.
- `src/` — Core research pipeline (`data/`, `models/`, `explanations/`, `analysis/`).
- `backend/` — FastAPI server (`main.py`, `ml_service.py`, `data_service.py`, `schemas.py`, `Dockerfile`).
- `dashboard/` — 5-page React/Plotly frontend (`src/pages/`, `src/components/PlotlyChart.tsx`, `Dockerfile`, `nginx.conf`).

## 5. Docker Setup & Startup Instructions
1. Copy environment template if needed:
   ```bash
   cp .env.example .env
   ```
   Set `HF_CACHE_DIR` in `.env` to your local HuggingFace cache directory (e.g., `C:/Users/Friends/.cache/huggingface` on Windows or `~/.cache/huggingface` on Linux/macOS) so cached `google/muril-base-cased` and `FacebookAI/xlm-roberta-base` weights are reused without re-downloading.
2. Build and start the stack:
   ```bash
   docker compose up --build
   ```
3. Subsequent starts:
   ```bash
   docker compose up
   ```
4. **Access URLs & Ports:**
   - **Dashboard Frontend:** `http://localhost:3000`
   - **FastAPI Backend & OpenAPI Docs:** `http://localhost:8000/docs`
   - **Health Check:** `http://localhost:8000/api/health`

## 6. Local Development (Without Docker)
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

## 7. Live Experimentation & Resource Notes
- **Zero-Shot Only:** Live Experiment Lab runs inference on frozen pretrained models; it never trains or modifies benchmark CSVs.
- **Memory Management (16 GB RAM):** Models are loaded lazily on demand and cached via `MAX_CACHED_MODELS` (default `2`; set `MAX_CACHED_MODELS=1` on tighter RAM).
- **Known Limitations:** CPU Integrated Gradients with `ig_steps=20` can take 5–15 seconds per sentence; discrete masking creates out-of-distribution inputs; results from live inputs are exploratory and separate from the $N=1,679$ benchmark.
