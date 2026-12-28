import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.auth import UserProfileUpdateRequest, UserPublicResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get(
    "/profile",
    response_model=UserPublicResponse,
    summary="Get authenticated user profile",
    responses={401: {"description": "Authentication required"}},
)
def get_profile(current_user: User = Depends(get_current_user)) -> User:
    """Return the authenticated user's profile details."""
    return current_user


@router.put(
    "/profile",
    response_model=UserPublicResponse,
    summary="Update authenticated user's full name",
    responses={
        401: {"description": "Authentication required"},
        422: {"description": "Invalid payload or forbidden fields (e.g., role)"},
        503: {"description": "Database service unavailable"},
    },
)
def update_profile(
    payload: UserProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    """Allow authenticated users to update only their full name (never role)."""
    try:
        current_user.full_name = payload.full_name
        db.add(current_user)
        db.commit()
        db.refresh(current_user)
        return current_user
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Profile update failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update profile at this time.",
        )
