import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.core.security import get_current_user, require_admin
from app.models.enhancements import AdminAuditLog, CommunityPost
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Community Scam Intelligence"])


class CommunityPostCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(..., min_length=6, max_length=180)
    category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=20, max_length=2500)
    scam_pattern: str | None = Field(default=None, max_length=300)


class CommunityStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["pending", "approved", "flagged", "removed"]


def _serialize_post(p: CommunityPost) -> dict:
    return {
        "id": p.id,
        "title": p.title,
        "category": p.category,
        "description": p.description,
        "scam_pattern": p.scam_pattern,
        "status": p.status,
        "helpful_votes": p.helpful_votes,
        "abuse_reports": p.abuse_reports,
        "created_at": p.created_at.isoformat(),
    }


@router.get("/api/community")
def list_community_posts(
    category: str | None = Query(default=None, max_length=80),
    post_status: str | None = Query(
        default=None, alias="status", pattern="^(pending|approved|flagged)$"
    ),
    search: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
) -> list[dict]:
    try:
        stmt = (
            select(CommunityPost)
            .where(CommunityPost.status != "removed")
            .order_by(CommunityPost.created_at.desc(), CommunityPost.id.desc())
        )
        if category:
            stmt = stmt.where(CommunityPost.category == category.strip())
        if post_status:
            stmt = stmt.where(CommunityPost.status == post_status)
        if search and search.strip():
            like = f"%{search.strip()}%"
            stmt = stmt.where(CommunityPost.title.ilike(like) | CommunityPost.description.ilike(like))
        return [_serialize_post(p) for p in db.scalars(stmt.limit(100)).all()]
    except SQLAlchemyError as exc:
        logger.error("Community list error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to load community reports.")


@router.post(
    "/api/community",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("community_post", 10, 60))],
)
def create_community_post(
    payload: CommunityPostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        # Duplicate prevention for same user + title
        dup = db.scalar(
            select(CommunityPost).where(
                CommunityPost.user_id == current_user.id,
                CommunityPost.title == payload.title.strip(),
            )
        )
        if dup:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You have already submitted a warning with this title.",
            )
        post = CommunityPost(
            user_id=current_user.id,
            title=payload.title.strip(),
            category=payload.category.strip(),
            description=payload.description.strip(),
            scam_pattern=payload.scam_pattern.strip() if payload.scam_pattern else None,
            status="pending",
        )
        db.add(post)
        db.commit()
        db.refresh(post)
        return _serialize_post(post)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Community create error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to publish community report.")


@router.post("/api/community/{post_id}/vote")
def vote_helpful(
    post_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        post = db.get(CommunityPost, post_id)
        if not post or post.status == "removed":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
        post.helpful_votes += 1
        db.commit()
        return {"id": post.id, "helpful_votes": post.helpful_votes}
    except HTTPException:
        raise
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to vote.")


@router.post("/api/community/{post_id}/flag")
def flag_community_post(
    post_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        post = db.get(CommunityPost, post_id)
        if not post:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
        post.abuse_reports += 1
        if post.abuse_reports >= 3 and post.status == "approved":
            post.status = "flagged"
        db.commit()
        return {"id": post.id, "abuse_reports": post.abuse_reports, "status": post.status}
    except HTTPException:
        raise
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to report abuse.")


@router.patch("/api/admin/community/{post_id}/status")
def admin_moderate_post(
    post_id: int,
    payload: CommunityStatusUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    try:
        post = db.get(CommunityPost, post_id)
        if not post:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
        post.status = payload.status
        db.add(
            AdminAuditLog(
                admin_user_id=admin.id,
                action="moderate_community_post",
                target_type="community_post",
                target_id=str(post_id),
                details=f"Set status to {payload.status}",
            )
        )
        db.commit()
        return _serialize_post(post)
    except HTTPException:
        raise
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to moderate post.")
