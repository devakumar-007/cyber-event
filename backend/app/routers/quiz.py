from decimal import Decimal, ROUND_HALF_UP
import logging
import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.quiz_attempt import QuizAttempt
from app.models.quiz_question import QuizQuestion
from app.models.user import User
from app.schemas.quiz import (
    QuizAttemptPageResponse,
    QuizAttemptResponse,
    QuizQuestionPublicResponse,
    QuizQuestionResultItem,
    QuizSubmitRequest,
    QuizSubmitResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/quiz", tags=["Quiz"])


@router.get(
    "/questions",
    response_model=list[QuizQuestionPublicResponse],
    summary="List quiz questions (without exposing correct answers)",
)
def list_quiz_questions(
    category: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[QuizQuestion]:
    """Return quiz questions and options without revealing correct_option or explanation."""
    try:
        stmt = select(QuizQuestion).order_by(QuizQuestion.id.asc())
        if category and category.strip():
            stmt = stmt.where(QuizQuestion.category == category.strip())
        stmt = stmt.offset(offset).limit(limit)
        return list(db.scalars(stmt).all())
    except SQLAlchemyError as exc:
        logger.error("Failed to list quiz questions: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve quiz questions at this time.",
        )


@router.get(
    "/questions/{question_id}",
    response_model=QuizQuestionPublicResponse,
    summary="Get a single quiz question (without exposing correct answer)",
    responses={404: {"description": "Quiz question not found"}},
)
def get_quiz_question(
    question_id: int,
    db: Session = Depends(get_db),
) -> QuizQuestion:
    """Return a single quiz question without revealing correct_option or explanation."""
    if question_id <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="question_id must be a positive integer.",
        )
    try:
        question = db.get(QuizQuestion, question_id)
    except SQLAlchemyError as exc:
        logger.error(
            "Failed to fetch quiz question %s: %s",
            question_id,
            exc.__class__.__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        )
    if question is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz question not found.",
        )
    return question


@router.post(
    "/submit",
    response_model=QuizSubmitResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit quiz answers and compute score on the backend (Authenticated)",
    responses={
        401: {"description": "Authentication required"},
        404: {"description": "One or more submitted question IDs do not exist"},
        422: {"description": "Duplicate question IDs or invalid answer options"},
        503: {"description": "Database service unavailable"},
    },
)
def submit_quiz(
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizSubmitResponse:
    """Validate answers, calculate score strictly on the backend, and store attempt."""
    submitted_ids = [ans.question_id for ans in payload.answers]

    try:
        questions = list(
            db.scalars(
                select(QuizQuestion).where(QuizQuestion.id.in_(submitted_ids))
            ).all()
        )
        questions_by_id = {q.id: q for q in questions}

        missing_ids = sorted(set(submitted_ids) - set(questions_by_id.keys()))
        if missing_ids:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Invalid quiz question ID(s): {missing_ids}",
            )

        correct_count = 0
        results: list[QuizQuestionResultItem] = []

        for ans in payload.answers:
            question = questions_by_id[ans.question_id]
            is_correct = ans.selected_option == question.correct_option
            if is_correct:
                correct_count += 1
            results.append(
                QuizQuestionResultItem(
                    question_id=question.id,
                    question=question.question,
                    category=question.category,
                    selected_option=ans.selected_option,
                    correct_option=question.correct_option,
                    is_correct=is_correct,
                    explanation=question.explanation,
                )
            )

        total_questions = len(payload.answers)
        score_decimal = (
            Decimal(correct_count) * Decimal(100) / Decimal(total_questions)
        ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        attempt = QuizAttempt(
            user_id=current_user.id,
            total_questions=total_questions,
            correct_answers=correct_count,
            score=score_decimal,
        )
        db.add(attempt)
        db.commit()
        db.refresh(attempt)

        score_float = float(score_decimal)
        if score_float >= 85:
            message = "Excellent cyber awareness! You spot online threats reliably."
        elif score_float >= 60:
            message = "Good effort! Review a few awareness guides to strengthen weak areas."
        else:
            message = "Keep learning! Explore the Cyber Awareness Hub and retry the quiz."

        return QuizSubmitResponse(
            attempt_id=attempt.id,
            total_questions=total_questions,
            correct_answers=correct_count,
            score=score_float,
            result_message=message,
            completed_at=attempt.completed_at,
            results=results,
        )
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to submit quiz attempt: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to record quiz submission at this time.",
        )


@router.get(
    "/my-attempts",
    response_model=QuizAttemptPageResponse,
    summary="List authenticated user's quiz attempt history (paginated)",
    responses={
        401: {"description": "Authentication required"},
        503: {"description": "Database service unavailable"},
    },
)
def list_my_quiz_attempts(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizAttemptPageResponse:
    """Return paginated quiz attempts strictly owned by the current user, newest first."""
    try:
        total = int(
            db.scalar(
                select(func.count(QuizAttempt.id)).where(
                    QuizAttempt.user_id == current_user.id
                )
            )
            or 0
        )
        offset = (page - 1) * page_size
        stmt = (
            select(QuizAttempt)
            .where(QuizAttempt.user_id == current_user.id)
            .order_by(QuizAttempt.completed_at.desc(), QuizAttempt.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        attempts = list(db.scalars(stmt).all())
        items = [
            QuizAttemptResponse(
                id=a.id,
                total_questions=a.total_questions,
                correct_answers=a.correct_answers,
                score=float(a.score),
                completed_at=a.completed_at,
            )
            for a in attempts
        ]
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return QuizAttemptPageResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch quiz history: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve quiz history at this time.",
        )
