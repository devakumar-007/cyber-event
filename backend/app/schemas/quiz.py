from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class QuizQuestionPublicResponse(BaseModel):
    """Public quiz question schema — intentionally omits correct_option and explanation."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    question: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    category: str


class QuizAnswerItem(BaseModel):
    """Single answer submitted by the user."""

    model_config = ConfigDict(extra="forbid")

    question_id: int = Field(..., gt=0)
    selected_option: Literal["A", "B", "C", "D"]


class QuizSubmitRequest(BaseModel):
    """Quiz submission request (never accepts a frontend-calculated score)."""

    model_config = ConfigDict(extra="forbid")

    answers: list[QuizAnswerItem] = Field(..., min_length=1, max_length=100)

    @field_validator("answers")
    @classmethod
    def reject_duplicate_questions(
        cls, value: list[QuizAnswerItem]
    ) -> list[QuizAnswerItem]:
        seen: set[int] = set()
        for item in value:
            if item.question_id in seen:
                raise ValueError(
                    f"Duplicate question_id {item.question_id} in quiz submission."
                )
            seen.add(item.question_id)
        return value


class QuizQuestionResultItem(BaseModel):
    """Detailed explanation returned only after quiz submission."""

    question_id: int
    question: str
    category: str
    selected_option: Literal["A", "B", "C", "D"]
    correct_option: Literal["A", "B", "C", "D"]
    is_correct: bool
    explanation: str


class QuizSubmitResponse(BaseModel):
    """Server-calculated quiz score and post-submission explanations."""

    attempt_id: int
    total_questions: int
    correct_answers: int
    score: float
    result_message: str
    completed_at: datetime
    results: list[QuizQuestionResultItem]


class QuizAttemptResponse(BaseModel):
    """Stored quiz attempt summary."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    total_questions: int
    correct_answers: int
    score: float
    completed_at: datetime


class QuizAttemptPageResponse(BaseModel):
    """Paginated response for authenticated user's quiz attempt history."""

    items: list[QuizAttemptResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
