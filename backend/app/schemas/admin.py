from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class TimeSeriesPoint(BaseModel):
    date: str
    count: int


class AdminOverviewAnalytics(BaseModel):
    total_users: int
    total_scam_reports: int
    pending_scam_reports: int
    reviewed_scam_reports: int
    resolved_scam_reports: int
    total_urls_analyzed: int
    total_quiz_attempts: int


class ScamReportAnalytics(BaseModel):
    total: int
    by_status: dict[str, int]
    by_category: dict[str, int]
    over_time: list[TimeSeriesPoint]


class UrlAnalyticsResponse(BaseModel):
    total: int
    low_risk: int
    medium_risk: int
    high_risk: int
    unknown: int
    over_time: list[TimeSeriesPoint]


class QuizPerformanceAnalytics(BaseModel):
    total_attempts: int
    unique_participants: int
    average_score: float
    highest_score: float
    score_distribution: dict[str, int]
    over_time: list[TimeSeriesPoint]


class AdminUserItem(BaseModel):
    """Public admin view of a user — never exposes password_hash."""

    id: int
    full_name: str
    email: str
    role: Literal["user", "admin"]
    created_at: datetime
    updated_at: datetime
    reports_count: int = 0
    url_scans_count: int = 0
    quiz_attempts_count: int = 0


class AdminUserPageResponse(BaseModel):
    items: list[AdminUserItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminUserRoleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "admin"]


class QuizQuestionAdminBase(BaseModel):
    question: str = Field(..., min_length=10, max_length=2000)
    option_a: str = Field(..., min_length=1, max_length=500)
    option_b: str = Field(..., min_length=1, max_length=500)
    option_c: str = Field(..., min_length=1, max_length=500)
    option_d: str = Field(..., min_length=1, max_length=500)
    correct_option: Literal["A", "B", "C", "D"]
    explanation: str = Field(..., min_length=10, max_length=2000)
    category: str = Field(..., min_length=2, max_length=100)

    @field_validator(
        "question", "option_a", "option_b", "option_c", "option_d", "explanation", "category"
    )
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class QuizQuestionAdminCreate(QuizQuestionAdminBase):
    """Admin request schema to add a quiz question."""


class QuizQuestionAdminUpdate(BaseModel):
    question: str | None = Field(default=None, min_length=10, max_length=2000)
    option_a: str | None = Field(default=None, min_length=1, max_length=500)
    option_b: str | None = Field(default=None, min_length=1, max_length=500)
    option_c: str | None = Field(default=None, min_length=1, max_length=500)
    option_d: str | None = Field(default=None, min_length=1, max_length=500)
    correct_option: Literal["A", "B", "C", "D"] | None = None
    explanation: str | None = Field(default=None, min_length=10, max_length=2000)
    category: str | None = Field(default=None, min_length=2, max_length=100)

    @field_validator(
        "question", "option_a", "option_b", "option_c", "option_d", "explanation", "category"
    )
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class QuizQuestionAdminResponse(QuizQuestionAdminBase):
    """Full quiz question schema returned exclusively to admins."""

    model_config = ConfigDict(from_attributes=True)

    id: int
