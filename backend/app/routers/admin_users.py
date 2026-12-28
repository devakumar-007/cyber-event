import logging
import math
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.quiz_attempt import QuizAttempt
from app.models.scam_report import ScamReport
from app.models.url_analysis import UrlAnalysis
from app.models.user import User
from app.schemas.admin import (
    AdminUserItem,
    AdminUserPageResponse,
    AdminUserRoleUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter(
    prefix="/api/admin/users",
    tags=["Admin User Management"],
)


def _get_user_counts(db: Session, user_id: int) -> tuple[int, int, int]:
    reports_count = int(
        db.scalar(
            select(func.count(ScamReport.id)).where(ScamReport.user_id == user_id)
        )
        or 0
    )
    url_scans_count = int(
        db.scalar(
            select(func.count(UrlAnalysis.id)).where(UrlAnalysis.user_id == user_id)
        )
        or 0
    )
    quiz_attempts_count = int(
        db.scalar(
            select(func.count(QuizAttempt.id)).where(QuizAttempt.user_id == user_id)
        )
        or 0
    )
    return reports_count, url_scans_count, quiz_attempts_count


def _to_user_item(db: Session, user: User) -> AdminUserItem:
    reports_count, url_scans_count, quiz_attempts_count = _get_user_counts(
        db, user.id
    )
    role_value: Literal["user", "admin"] = (
        "admin" if user.role == "admin" else "user"
    )
    return AdminUserItem(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=role_value,
        created_at=user.created_at,
        updated_at=user.updated_at,
        reports_count=reports_count,
        url_scans_count=url_scans_count,
        quiz_attempts_count=quiz_attempts_count,
    )


@router.get(
    "",
    response_model=AdminUserPageResponse,
    summary="List registered users with search, role filter, and pagination (Admin only)",
)
def admin_list_users(
    search: str | None = Query(default=None, max_length=120),
    role: str | None = Query(default=None, pattern="^(user|admin)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserPageResponse:
    """List users without ever exposing password_hash."""
    try:
        filters = []
        if role:
            filters.append(User.role == role)
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(User.full_name.ilike(pattern), User.email.ilike(pattern))
            )

        count_stmt = select(func.count(User.id))
        if filters:
            count_stmt = count_stmt.where(*filters)
        total = int(db.scalar(count_stmt) or 0)

        offset = (page - 1) * page_size
        stmt = (
            select(User)
            .order_by(User.created_at.desc(), User.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        if filters:
            stmt = stmt.where(*filters)

        users = list(db.scalars(stmt).all())
        items = [_to_user_item(db, u) for u in users]
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return AdminUserPageResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except SQLAlchemyError as exc:
        logger.error("Admin list users failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve users at this time.",
        )


@router.get(
    "/{user_id}",
    response_model=AdminUserItem,
    summary="Get a single user's details (Admin only)",
    responses={404: {"description": "User not found"}},
)
def admin_get_user(
    user_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserItem:
    """Return user details and activity counts without exposing password_hash."""
    if user_id <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="user_id must be a positive integer.",
        )
    try:
        user = db.get(User, user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found.",
            )
        return _to_user_item(db, user)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        logger.error("Admin get user %s failed: %s", user_id, exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve user details at this time.",
        )


@router.patch(
    "/{user_id}/role",
    response_model=AdminUserItem,
    summary="Update a user's role between user and admin (Admin only)",
    responses={
        400: {"description": "Cannot remove your own admin access"},
        403: {"description": "Admin role required"},
        404: {"description": "User not found"},
    },
)
def admin_update_user_role(
    user_id: int,
    payload: AdminUserRoleUpdate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserItem:
    """Update a user's role while preventing self-demotion by the current admin."""
    if user_id <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="user_id must be a positive integer.",
        )
    if user_id == current_admin.id and payload.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot remove their own admin access.",
        )
    try:
        user = db.get(User, user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found.",
            )
        user.role = payload.role
        db.commit()
        db.refresh(user)
        return _to_user_item(db, user)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin update role failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update user role at this time.",
        )
