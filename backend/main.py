from __future__ import annotations

import logging
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from backend import data_service, ml_service
from backend.schemas import ExperimentRequest, ExperimentResponse, HealthResponse

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("dsafe.api")

app = FastAPI(
    title="D-SAFE Hindi XAI Research API",
    description="Backend API for Devanagari Hindi Lexical Sensitivity, Explanation Stability, Faithfulness, and Live Experimentation.",
    version="1.0.0",
)

allowed_origins = os.environ.get("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="d-safe-research-backend",
        device=str(ml_service.DEVICE),
        data_available=(data_service.DATA_DIR / "PRIMARY_BENCHMARK_ADJUDICATED.csv").exists(),
        results_available=(data_service.RESULTS_DIR / "dashboard_data" / "tokenization_summary.csv").exists(),
        loaded_models=ml_service.get_loaded_model_keys(),
        available_models={k: v["model_id"] for k, v in ml_service.MODEL_SPECS.items()},
    )


@app.get("/api/project/overview")
def project_overview():
    return data_service.get_project_overview()


@app.get("/api/dataset/summary")
def dataset_summary():
    return data_service.get_dataset_summary()


@app.get("/api/dataset/samples")
def dataset_samples(
    search: str = Query(default="", max_length=200),
    track: str = Query(default="ALL"),
    contrast_label: str = Query(default="ALL"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
):
    return data_service.query_dataset_samples(
        search=search,
        track=track,
        contrast_label=contrast_label,
        page=page,
        page_size=page_size,
    )


@app.get("/api/results/tokenization")
def results_tokenization():
    return data_service.get_tokenization_and_scoring_results()


@app.get("/api/results/stability")
def results_stability():
    return data_service.get_stability_and_faithfulness_results()


@app.get("/api/results/faithfulness")
def results_faithfulness():
    res = data_service.get_stability_and_faithfulness_results()
    return {
        "faithfulness_summary": res["faithfulness_summary"],
        "rq5_correlations": res["rq5_correlations"],
    }


@app.get("/api/results/figures")
def results_figures():
    return {"figures": data_service.get_figures_inventory()}


@app.get("/api/results/figures/{filename}")
def get_figure_image(filename: str):
    fig_path = (data_service.RESULTS_DIR / "figures" / Path(filename).name).resolve()
    if not fig_path.exists() or fig_path.parent != (data_service.RESULTS_DIR / "figures").resolve():
        raise HTTPException(status_code=404, detail="Figure not found")
    return FileResponse(fig_path)


@app.get("/api/models/status")
def models_status():
    return {"models": ml_service.get_models_status()}


@app.post("/api/experiment/predict", response_model=ExperimentResponse)
def experiment_predict(req: ExperimentRequest):
    payload = req.model_dump()
    payload["run_faithfulness"] = False
    try:
        return ml_service.run_live_experiment(payload)
    except Exception as exc:
        logger.exception("Live prediction failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/experiment/explain", response_model=ExperimentResponse)
def experiment_explain(req: ExperimentRequest):
    try:
        return ml_service.run_live_experiment(req.model_dump())
    except Exception as exc:
        logger.exception("Live explanation failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/experiment/compare", response_model=ExperimentResponse)
def experiment_compare(req: ExperimentRequest):
    if not req.modified_sentence:
        raise HTTPException(status_code=422, detail="modified_sentence is required for pair comparison.")
    try:
        return ml_service.run_live_experiment(req.model_dump())
    except Exception as exc:
        logger.exception("Live comparison failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
