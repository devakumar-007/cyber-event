import logging
import math

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.awareness_content import AwarenessContent
from app.models.user import User
from app.schemas.awareness import (
    AwarenessContentCreate,
    AwarenessContentResponse,
    AwarenessContentUpdate,
    AwarenessPageResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/awareness", tags=["Awareness Content"])


@router.get(
    "",
    response_model=AwarenessPageResponse,
    summary="List cyber awareness guides (filterable & paginated)",
)
def list_awareness_content(
    category: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> AwarenessPageResponse:
    """Return paginated awareness guides with optional category and search filters."""
    try:
        filters = []
        if category and category.strip():
            filters.append(AwarenessContent.category == category.strip())
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    AwarenessContent.title.ilike(pattern),
                    AwarenessContent.description.ilike(pattern),
                    AwarenessContent.category.ilike(pattern),
                )
            )

        count_stmt = select(func.count(AwarenessContent.id))
        if filters:
            count_stmt = count_stmt.where(*filters)
        total = int(db.scalar(count_stmt) or 0)

        offset = (page - 1) * page_size
        stmt = (
            select(AwarenessContent)
            .order_by(AwarenessContent.id.asc())
            .offset(offset)
            .limit(page_size)
        )
        if filters:
            stmt = stmt.where(*filters)

        items = list(db.scalars(stmt).all())
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return AwarenessPageResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch awareness content: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve awareness content at this time.",
        )


@router.get(
    "/{content_id}",
    response_model=AwarenessContentResponse,
    summary="Get a single awareness guide by ID",
    responses={404: {"description": "Awareness guide not found"}},
)
def get_awareness_content(
    content_id: int,
    db: Session = Depends(get_db),
) -> AwarenessContent:
    """Return a single awareness guide by its primary key ID."""
    if content_id <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="content_id must be a positive integer.",
        )
    try:
        item = db.get(AwarenessContent, content_id)
    except SQLAlchemyError as exc:
        logger.error(
            "Failed to fetch awareness item %s: %s",
            content_id,
            exc.__class__.__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Awareness guide not found.",
        )
    return item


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
def create_awareness_content(
    payload: AwarenessContentCreate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AwarenessContent:
    """Create a new cyber awareness guide (admin users only)."""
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
        logger.error("Create awareness failed: %s", exc.__class__.__name__)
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
def update_awareness_content(
    content_id: int,
    payload: AwarenessContentUpdate,
    _admin: User = Depends(require_admin),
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
        logger.error("Update awareness failed: %s", exc.__class__.__name__)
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
def delete_awareness_content(
    content_id: int,
    _admin: User = Depends(require_admin),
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
        logger.error("Delete awareness failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to delete awareness guide at this time.",
        )
