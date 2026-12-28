import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.awareness_content import AwarenessContent
from app.models.enhancements import SecurityChecklistItem, UserLearningProgress
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Learning Center & Checklist"])

CHECKLIST_DEFINITIONS = [
    {"key": "unique_passwords", "category": "Passwords", "title": "Use strong, unique passwords for every account", "tip": "Use 12+ character passphrases or a reputable password manager. Never reuse banking or email passwords."},
    {"key": "mfa_enabled", "category": "Authentication", "title": "Enable Multi-Factor Authentication (MFA / 2FA)", "tip": "Prefer authenticator apps or hardware security keys over SMS OTPs on email, banking, and social accounts."},
    {"key": "recovery_options", "category": "Recovery", "title": "Verify recovery email and phone number", "tip": "Keep backup recovery details current so attackers cannot lock you out during an incident."},
    {"key": "os_updates", "category": "Devices", "title": "Keep phone, OS, and browser up to date", "tip": "Enable automatic security updates to patch known browser and mobile vulnerabilities."},
    {"key": "app_permissions", "category": "Privacy", "title": "Review app permissions (SMS, Contacts, Location)", "tip": "Revoke unnecessary SMS-reading or accessibility permissions from untrusted apps."},
    {"key": "official_stores", "category": "Devices", "title": "Install apps strictly from official app stores", "tip": "Never sideload APK files received via SMS, WhatsApp, or email links."},
    {"key": "upi_limits", "category": "Payments", "title": "Set conservative daily UPI & card transaction limits", "tip": "Lower per-transaction limits reduce potential financial impact if credentials are exposed."},
    {"key": "bank_alerts", "category": "Payments", "title": "Enable real-time SMS/email transaction alerts", "tip": "Instant alerts help you freeze cards and dial 1930 quickly if unauthorized charges occur."},
    {"key": "social_privacy", "category": "Privacy", "title": "Lock down social media profile visibility", "tip": "Hide phone numbers, birthdates, and friend lists from strangers to prevent spear-phishing."},
    {"key": "backup_data", "category": "Recovery", "title": "Back up critical files offline or in encrypted cloud", "tip": "3-2-1 backups protect you against ransomware and accidental device loss."},
]
VALID_CHECKLIST_KEYS = {item["key"] for item in CHECKLIST_DEFINITIONS}


class LearningProgressUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    completed: bool | None = None
    bookmarked: bool | None = None
    level: Literal["beginner", "intermediate", "advanced"] | None = None


class ChecklistUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    completed: bool


@router.get("/api/learning/progress")
def get_learning_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    try:
        rows = list(
            db.scalars(
                select(UserLearningProgress).where(
                    UserLearningProgress.user_id == current_user.id
                )
            ).all()
        )
        return [
            {
                "awareness_content_id": r.awareness_content_id,
                "completed": bool(r.completed),
                "bookmarked": bool(r.bookmarked),
                "level": r.level,
                "updated_at": r.updated_at.isoformat(),
            }
            for r in rows
        ]
    except SQLAlchemyError as exc:
        logger.error("Learning progress error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to load learning progress.")


@router.put("/api/learning/progress/{content_id}")
def update_learning_progress(
    content_id: int,
    payload: LearningProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        content = db.get(AwarenessContent, content_id)
        if not content:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found.")
        prog = db.scalar(
            select(UserLearningProgress).where(
                UserLearningProgress.user_id == current_user.id,
                UserLearningProgress.awareness_content_id == content_id,
            )
        )
        if prog is None:
            prog = UserLearningProgress(
                user_id=current_user.id,
                awareness_content_id=content_id,
                completed=bool(payload.completed) if payload.completed is not None else False,
                bookmarked=bool(payload.bookmarked) if payload.bookmarked is not None else False,
                level=payload.level or "beginner",
            )
            db.add(prog)
        else:
            if payload.completed is not None:
                prog.completed = payload.completed
            if payload.bookmarked is not None:
                prog.bookmarked = payload.bookmarked
            if payload.level is not None:
                prog.level = payload.level
        db.commit()
        db.refresh(prog)
        return {
            "awareness_content_id": prog.awareness_content_id,
            "completed": bool(prog.completed),
            "bookmarked": bool(prog.bookmarked),
            "level": prog.level,
            "updated_at": prog.updated_at.isoformat(),
        }
    except HTTPException:
        raise
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to update learning progress.")


@router.get("/api/checklist")
def get_security_checklist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        rows = list(
            db.scalars(
                select(SecurityChecklistItem).where(
                    SecurityChecklistItem.user_id == current_user.id
                )
            ).all()
        )
        completed_map = {r.item_key: bool(r.completed) for r in rows}
        items = [{**d, "completed": completed_map.get(d["key"], False)} for d in CHECKLIST_DEFINITIONS]
        done_count = sum(1 for i in items if i["completed"])
        total = len(items)
        return {
            "items": items,
            "completed_count": done_count,
            "total_count": total,
            "completion_percent": round((done_count / total) * 100) if total else 0,
        }
    except SQLAlchemyError:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to load security checklist.")


@router.put("/api/checklist/{item_key}")
def update_checklist_item(
    item_key: str,
    payload: ChecklistUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if item_key not in VALID_CHECKLIST_KEYS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown checklist item.")
    try:
        row = db.scalar(
            select(SecurityChecklistItem).where(
                SecurityChecklistItem.user_id == current_user.id,
                SecurityChecklistItem.item_key == item_key,
            )
        )
        if row is None:
            row = SecurityChecklistItem(
                user_id=current_user.id, item_key=item_key, completed=payload.completed
            )
            db.add(row)
        else:
            row.completed = payload.completed
        db.commit()
        return {"key": item_key, "completed": bool(row.completed)}
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to save checklist state.")
