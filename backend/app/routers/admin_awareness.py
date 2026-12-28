import logging

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.awareness_content import AwarenessContent
from app.schemas.awareness import (
    AwarenessContentCreate,
    AwarenessContentResponse,
    AwarenessContentUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter(
    prefix="/api/admin/awareness",
    tags=["Admin Awareness Content"],
    dependencies=[Depends(require_admin)],
)


@router.post(
    "",
    response_model=AwarenessContentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create awareness guide (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        409: {"description": "Duplicate guide title in category"},
    },
)
def admin_create_awareness(
    payload: AwarenessContentCreate,
    db: Session = Depends(get_db),
) -> AwarenessContent:
    """Create a new educational awareness guide (admin users only)."""
    try:
        item = AwarenessContent(**payload.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An awareness guide with this title and category already exists.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin create awareness failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to create awareness guide at this time.",
        )


@router.put(
    "/{content_id}",
    response_model=AwarenessContentResponse,
    summary="Update awareness guide (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        404: {"description": "Awareness guide not found"},
    },
)
def admin_update_awareness(
    content_id: int,
    payload: AwarenessContentUpdate,
    db: Session = Depends(get_db),
) -> AwarenessContent:
    """Update an existing awareness guide (admin users only)."""
    try:
        item = db.get(AwarenessContent, content_id)
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Awareness guide not found.",
            )
        updates = payload.model_dump(exclude_unset=True)
        for key, value in updates.items():
            setattr(item, key, value)
        db.commit()
        db.refresh(item)
        return item
    except HTTPException:
        raise
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate awareness guide title and category.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin update awareness failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update awareness guide at this time.",
        )


@router.delete(
    "/{content_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete awareness guide (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        404: {"description": "Awareness guide not found"},
    },
)
def admin_delete_awareness(
    content_id: int,
    db: Session = Depends(get_db),
) -> Response:
    """Delete an awareness guide (admin users only)."""
    try:
        item = db.get(AwarenessContent, content_id)
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Awareness guide not found.",
            )
        db.delete(item)
        db.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin delete awareness failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to delete awareness guide at this time.",
        )
