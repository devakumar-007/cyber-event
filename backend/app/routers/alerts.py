from datetime import date
import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.enhancements import AdminAuditLog, ScamAlert
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Scam Alerts"])


class AlertCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(..., min_length=5, max_length=200)
    category: str = Field(..., min_length=2, max_length=80)
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    source_name: str = Field(..., min_length=2, max_length=160)
    source_url: str | None = Field(default=None, max_length=500)
    summary: str = Field(..., min_length=15, max_length=3000)
    precautions: str = Field(..., min_length=10, max_length=2000)
    published_at: date
    is_verified: bool = True


def _serialize_alert(a: ScamAlert) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "category": a.category,
        "severity": a.severity,
        "source_name": a.source_name,
        "source_url": a.source_url,
        "summary": a.summary,
        "precautions": a.precautions,
        "published_at": a.published_at.isoformat(),
        "is_verified": bool(a.is_verified),
        "created_at": a.created_at.isoformat(),
    }


@router.get("/api/alerts")
def list_alerts(
    category: str | None = Query(default=None, max_length=80),
    severity: str | None = Query(default=None, pattern="^(low|medium|high|critical)$"),
    search: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
) -> list[dict]:
    try:
        stmt = select(ScamAlert).order_by(ScamAlert.published_at.desc(), ScamAlert.id.desc())
        if category:
            stmt = stmt.where(ScamAlert.category == category.strip())
        if severity:
            stmt = stmt.where(ScamAlert.severity == severity)
        if search and search.strip():
            like = f"%{search.strip()}%"
            stmt = stmt.where(ScamAlert.title.ilike(like) | ScamAlert.summary.ilike(like))
        return [_serialize_alert(a) for a in db.scalars(stmt).all()]
    except SQLAlchemyError as exc:
        logger.error("Failed to list alerts: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to load scam alerts right now.",
        )


@router.post("/api/admin/alerts", status_code=status.HTTP_201_CREATED)
def create_alert(
    payload: AlertCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    try:
        alert = ScamAlert(**payload.model_dump())
        db.add(alert)
        db.flush()
        db.add(
            AdminAuditLog(
                admin_user_id=admin.id,
                action="create_scam_alert",
                target_type="scam_alert",
                target_id=str(alert.id),
                details=f"Published alert: {alert.title[:120]}",
            )
        )
        db.commit()
        db.refresh(alert)
        return _serialize_alert(alert)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to create alert: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to create scam alert.",
        )


@router.delete("/api/admin/alerts/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    try:
        alert = db.get(ScamAlert, alert_id)
        if not alert:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
        db.delete(alert)
        db.add(
            AdminAuditLog(
                admin_user_id=admin.id,
                action="delete_scam_alert",
                target_type="scam_alert",
                target_id=str(alert_id),
                details="Removed scam alert",
            )
        )
        db.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to delete alert: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to delete scam alert.",
        )
