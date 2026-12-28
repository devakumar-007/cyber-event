from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.services.url_analyzer import MAX_URL_LENGTH, validate_and_normalize_url


class HeuristicIndicatorResponse(BaseModel):
    code: str
    group: str
    title: str
    detail: str
    weight: int
    severity: Literal["low", "medium", "high"]


class UrlAnalysisRequest(BaseModel):
    """Request payload for submitting a URL to the Scam URL Checker."""

    model_config = ConfigDict(extra="forbid")

    url: str = Field(
        ...,
        min_length=1,
        max_length=MAX_URL_LENGTH,
        description="Website URL using http:// or https://",
        examples=["https://example.com"],
    )

    @field_validator("url")
    @classmethod
    def check_url_format(cls, value: str) -> str:
        return validate_and_normalize_url(value)


class UrlAnalysisResponse(BaseModel):
    """Typed, explainable URL risk assessment combining threat intel and heuristics."""

    id: int
    submitted_url: str
    assessment_status: Literal[
        "confirmed_threat",
        "suspicious",
        "no_known_threat",
        "inconclusive",
        "scan_failed",
    ]
    status_label: str
    risk_level: Literal["low", "moderate", "medium", "high", "critical", "unavailable"]
    risk_label: str
    risk_score: int | None = Field(default=None, ge=0, le=100)
    confidence: Literal["high", "moderate", "low", "none"]
    confidence_reason: str
    threat_intel_status: Literal[
        "threat_detected", "no_threat_found", "not_configured", "error", "legacy"
    ]
    threat_intel_source: str = "Google Safe Browsing API v5"
    threat_types: list[str] = Field(default_factory=list)
    threat_labels: list[str] = Field(default_factory=list)
    direct_match: bool = False
    cache_duration: str | None = None
    cache_hit: bool = False
    checked_at: str | None = None
    heuristic_score: int = Field(default=0, ge=0, le=100)
    heuristic_indicators: list[str] = Field(default_factory=list)
    heuristic_details: list[HeuristicIndicatorResponse] = Field(default_factory=list)
    reasons: list[str]
    recommendation: str
    disclaimer: str
    deduplicated: bool = False
    analyzed_at: datetime


class UrlAnalysisHistoryResponse(BaseModel):
    """Paginated URL analysis history scoped strictly to the authenticated user."""

    items: list[UrlAnalysisResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
