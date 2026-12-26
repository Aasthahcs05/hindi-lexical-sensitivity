from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator

ModelChoice = Literal["muril", "xlm-r", "both"]
SingleModelKey = Literal["muril", "xlm-r"]
ExplanationMethod = Literal["attention", "integrated_gradients", "both"]


class HealthResponse(BaseModel):
    status: str
    service: str
    device: str
    data_available: bool
    results_available: bool
    loaded_models: list[str]
    available_models: dict[str, str]


class ModelStatusItem(BaseModel):
    key: str
    model_id: str
    display_name: str
    architecture: str
    tokenizer_type: str
    vocab_size: int
    loaded: bool
    cached_locally: bool
    device: str
    error: str | None = None


class ExperimentRequest(BaseModel):
    original_sentence: str = Field(..., min_length=1, max_length=1000)
    modified_sentence: str | None = Field(default=None, max_length=1000)
    target_original: str | None = Field(default=None, max_length=200)
    target_modified: str | None = Field(default=None, max_length=200)
    model: ModelChoice = "both"
    explanation_method: ExplanationMethod = "both"
    ig_steps: int = Field(default=20, ge=5, le=50)
    masking_fraction: float = Field(default=0.20, ge=0.10, le=0.50)
    run_faithfulness: bool = True

    @field_validator("original_sentence")
    @classmethod
    def check_original_not_blank(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Original sentence must not be empty.")
        return v.strip()

    @field_validator("modified_sentence", "target_original", "target_modified")
    @classmethod
    def strip_optional(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        return s if s else None


class TokenAttributionItem(BaseModel):
    position: int
    token: str
    token_id: int
    is_target: bool
    is_special: bool
    pll_log_prob: float | None = None
    attention_score: float | None = None
    ig_signed: float | None = None
    ig_abs: float | None = None


class SentenceAnalysisResult(BaseModel):
    sentence: str
    target_word: str
    target_auto_detected: bool
    target_subwords: list[str]
    target_subword_count: int
    is_single_subword: bool
    total_tokens: int
    scored_tokens: int
    pll_sum: float
    mean_log_prob: float
    mean_prob_confidence: float
    target_mean_logit: float | None = None
    top_predictions_for_target: list[dict[str, Any]] = []
    token_attributions: list[TokenAttributionItem] = []


class FaithfulnessLiveResult(BaseModel):
    masking_fraction: float
    k_tokens: int
    method: str
    original_top_k_drop: float | None = None
    original_bottom_k_drop: float | None = None
    original_random_k_drop: float | None = None
    original_gap: float | None = None
    modified_top_k_drop: float | None = None
    modified_bottom_k_drop: float | None = None
    modified_random_k_drop: float | None = None
    modified_gap: float | None = None
    note: str | None = None


class StabilityLiveResult(BaseModel):
    method: str
    aligned_context_tokens: int
    spearman_rho: float | None = None
    cosine_similarity: float | None = None
    top_k_jaccard: float | None = None
    note: str | None = None


class ModelExperimentOutput(BaseModel):
    model_key: str
    model_id: str
    display_name: str
    inference_time_ms: float
    original: SentenceAnalysisResult
    modified: SentenceAnalysisResult | None = None
    delta_target_subwords: int | None = None
    delta_total_tokens: int | None = None
    delta_pll_sum: float | None = None
    delta_mean_log_prob: float | None = None
    delta_confidence: float | None = None
    preferred_sentence: str | None = None
    stability: list[StabilityLiveResult] = []
    faithfulness: list[FaithfulnessLiveResult] = []
    limitations: list[str] = []


class ExperimentResponse(BaseModel):
    mode: Literal["single", "pair"]
    is_live_inference: bool = True
    disclaimer: str
    results: list[ModelExperimentOutput]
    cross_model_agreement: dict[str, Any] | None = None
