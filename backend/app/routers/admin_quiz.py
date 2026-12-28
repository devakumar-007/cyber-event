import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.quiz_question import QuizQuestion
from app.schemas.admin import (
    QuizQuestionAdminCreate,
    QuizQuestionAdminResponse,
    QuizQuestionAdminUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter(
    prefix="/api/admin/quiz/questions",
    tags=["Admin Quiz Management"],
    dependencies=[Depends(require_admin)],
)


@router.get(
    "",
    response_model=list[QuizQuestionAdminResponse],
    summary="List all quiz questions including answers & explanations (Admin only)",
)
def admin_list_quiz_questions(
    category: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
) -> list[QuizQuestion]:
    """Return quiz questions with correct_option and explanation for admin editing."""
    try:
        stmt = select(QuizQuestion).order_by(QuizQuestion.id.asc())
        if category and category.strip():
            stmt = stmt.where(QuizQuestion.category == category.strip())
        return list(db.scalars(stmt).all())
    except SQLAlchemyError as exc:
        logger.error("Admin list quiz questions failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve quiz questions at this time.",
        )


@router.post(
    "",
    response_model=QuizQuestionAdminResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new quiz question (Admin only)",
)
def admin_create_quiz_question(
    payload: QuizQuestionAdminCreate,
    db: Session = Depends(get_db),
) -> QuizQuestion:
    """Create a validated quiz question in the existing quiz_questions table."""
    try:
        question = QuizQuestion(**payload.model_dump())
        db.add(question)
        db.commit()
        db.refresh(question)
        return question
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin create quiz question failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to create quiz question at this time.",
        )


@router.put(
    "/{question_id}",
    response_model=QuizQuestionAdminResponse,
    summary="Update an existing quiz question (Admin only)",
    responses={404: {"description": "Quiz question not found"}},
)
def admin_update_quiz_question(
    question_id: int,
    payload: QuizQuestionAdminUpdate,
    db: Session = Depends(get_db),
) -> QuizQuestion:
    """Update an existing quiz question (admin users only)."""
    try:
        question = db.get(QuizQuestion, question_id)
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz question not found.",
            )
        updates = payload.model_dump(exclude_unset=True)
        for key, value in updates.items():
            setattr(question, key, value)
        db.commit()
        db.refresh(question)
        return question
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin update quiz question failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update quiz question at this time.",
        )


@router.delete(
    "/{question_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a quiz question (Admin only)",
    responses={404: {"description": "Quiz question not found"}},
)
def admin_delete_quiz_question(
    question_id: int,
    db: Session = Depends(get_db),
) -> Response:
    """Delete a quiz question (admin users only)."""
    try:
        question = db.get(QuizQuestion, question_id)
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz question not found.",
            )
        db.delete(question)
        db.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin delete quiz question failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to delete quiz question at this time.",
        )
