from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.services.url_analyzer import validate_and_normalize_url

SCAM_CATEGORIES = (
    "Phishing",
    "UPI Scam",
    "OTP Scam",
    "Fake Job Scam",
    "Social Media Scam",
    "Online Shopping Scam",
    "Investment Scam",
    "Other",
)


class ScamReportCreate(BaseModel):
    """Request payload for submitting a scam incident report."""

    model_config = ConfigDict(extra="forbid")

    scam_type: str = Field(
        ..., min_length=2, max_length=100, description="Category of scam"
    )
    website_url: str | None = Field(
        default=None, max_length=500, description="Optional suspicious website URL"
    )
    phone_number: str | None = Field(
        default=None, max_length=30, description="Optional suspicious phone number"
    )
    description: str = Field(
        ...,
        min_length=20,
        max_length=5000,
        description="Detailed description of the scam incident (min 20 characters)",
    )
    incident_date: date = Field(
        ..., description="Date the incident occurred (YYYY-MM-DD)"
    )

    @field_validator("scam_type", "description")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("website_url")
    @classmethod
    def validate_optional_url(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        normalized = validate_and_normalize_url(value)
        if len(normalized) > 500:
            raise ValueError("website_url must not exceed 500 characters.")
        return normalized

    @field_validator("phone_number")
    @classmethod
    def strip_optional_phone(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Enter a valid phone number (at least 5 characters).")
        return cleaned

    @model_validator(mode="after")
    def require_url_or_phone(self) -> "ScamReportCreate":
        if not self.website_url and not self.phone_number:
            raise ValueError(
                "Provide at least one website URL or phone number."
            )
        return self


class ScamReportStatusUpdate(BaseModel):
    """Admin-only schema to update scam report review status."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["pending", "reviewed", "resolved"]


class ScamReportResponse(BaseModel):
    """Response schema representing a stored scam report."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    scam_type: str
    website_url: str | None = None
    phone_number: str | None = None
    description: str
    incident_date: date
    status: Literal["pending", "reviewed", "resolved"]
    created_at: datetime


class ScamReportPageResponse(BaseModel):
    """Paginated response for authenticated user's own scam reports."""

    items: list[ScamReportResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminScamReportResponse(ScamReportResponse):
    """Admin view of a scam report with non-sensitive reporter display name."""

    reporter_name: str | None = None


class AdminScamReportListResponse(BaseModel):
    """Paginated admin report listing with platform status totals."""

    items: list[AdminScamReportResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    summary: dict[str, int]
