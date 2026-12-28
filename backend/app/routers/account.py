import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.awareness_content import AwarenessContent
from app.models.enhancements import (
    ScamAlert,
    ScanActivityLog,
    SecurityChecklistItem,
    UserLearningProgress,
    UserPreference,
)
from app.models.quiz_attempt import QuizAttempt
from app.models.scam_report import ScamReport
from app.models.url_analysis import UrlAnalysis
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/account", tags=["Account & Dashboard Summary"])

CHECKLIST_TOTAL = 10


class PreferencesUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    country: str = Field(default="India", min_length=2, max_length=60)
    email_alerts: bool = True
    scam_alert_notifications: bool = True
    share_anonymized_stats: bool = False


class DeleteAccountRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    confirmation: str


@router.get("/dashboard-summary")
def dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Return 100% real database-backed statistics for the user dashboard."""
    try:
        total_reports = int(
            db.scalar(select(func.count(ScamReport.id)).where(ScamReport.user_id == current_user.id)) or 0
        )
        pending_reports = int(
            db.scalar(
                select(func.count(ScamReport.id)).where(
                    ScamReport.user_id == current_user.id, ScamReport.status == "pending"
                )
            )
            or 0
        )
        verified_reports = int(
            db.scalar(
                select(func.count(ScamReport.id)).where(
                    ScamReport.user_id == current_user.id,
                    ScamReport.status.in_(["reviewed", "resolved"]),
                )
            )
            or 0
        )
        total_urls = int(
            db.scalar(select(func.count(UrlAnalysis.id)).where(UrlAnalysis.user_id == current_user.id)) or 0
        )
        quiz_rows = list(
            db.scalars(
                select(QuizAttempt)
                .where(QuizAttempt.user_id == current_user.id)
                .order_by(QuizAttempt.completed_at.desc())
                .limit(5)
            ).all()
        )
        total_attempts = int(
            db.scalar(select(func.count(QuizAttempt.id)).where(QuizAttempt.user_id == current_user.id)) or 0
        )
        best_score = max((float(q.score) for q in quiz_rows), default=None)

        lessons_total = int(db.scalar(select(func.count(AwarenessContent.id))) or 0)
        lessons_completed = int(
            db.scalar(
                select(func.count(UserLearningProgress.id)).where(
                    UserLearningProgress.user_id == current_user.id,
                    UserLearningProgress.completed.is_(True),
                )
            )
            or 0
        )
        checklist_done = int(
            db.scalar(
                select(func.count(SecurityChecklistItem.id)).where(
                    SecurityChecklistItem.user_id == current_user.id,
                    SecurityChecklistItem.completed.is_(True),
                )
            )
            or 0
        )

        # Common scam categories across user's reports (real DB grouping)
        cat_rows = db.execute(
            select(ScamReport.scam_type, func.count(ScamReport.id))
            .where(ScamReport.user_id == current_user.id)
            .group_by(ScamReport.scam_type)
            .order_by(func.count(ScamReport.id).desc())
            .limit(6)
        ).all()
        common_categories = [{"name": row[0], "count": int(row[1])} for row in cat_rows]

        # Recent scanner activity (privacy-safe metadata only)
        recent_scans = [
            {
                "id": s.id,
                "scan_type": s.scan_type,
                "risk_level": s.risk_level,
                "risk_score": s.risk_score,
                "summary_label": s.summary_label,
                "created_at": s.created_at.isoformat(),
            }
            for s in db.scalars(
                select(ScanActivityLog)
                .where(ScanActivityLog.user_id == current_user.id)
                .order_by(ScanActivityLog.created_at.desc())
                .limit(6)
            ).all()
        ]

        # Recent official alerts
        recent_alerts = [
            {
                "id": a.id,
                "title": a.title,
                "category": a.category,
                "severity": a.severity,
                "source_name": a.source_name,
                "published_at": a.published_at.isoformat(),
            }
            for a in db.scalars(
                select(ScamAlert).order_by(ScamAlert.published_at.desc()).limit(4)
            ).all()
        ]

        # Personalized recommendations grounded in user progress
        recommendations: list[str] = []
        if checklist_done < CHECKLIST_TOTAL:
            recommendations.append(
                f"Complete your Security Checklist ({checklist_done}/{CHECKLIST_TOTAL} done) to harden account recovery and MFA."
            )
        if total_attempts == 0:
            recommendations.append("Take the Cyber Safety Quiz to establish your phishing & scam readiness baseline.")
        if lessons_completed < lessons_total:
            recommendations.append(
                f"Explore Cyber Awareness lessons ({lessons_completed}/{lessons_total} completed) to spot UPI & impersonation traps."
            )
        if not recommendations:
            recommendations.append("Great security hygiene! Review the Scam Alert Center periodically for new advisories.")

        return {
            "reports": {
                "total": total_reports,
                "pending": pending_reports,
                "verified_or_resolved": verified_reports,
            },
            "urls_analyzed": total_urls,
            "quiz": {
                "total_attempts": total_attempts,
                "latest_score": float(quiz_rows[0].score) if quiz_rows else None,
                "best_score": best_score,
            },
            "learning": {
                "completed_lessons": lessons_completed,
                "total_lessons": lessons_total,
            },
            "checklist": {
                "completed": checklist_done,
                "total": CHECKLIST_TOTAL,
                "percent": round((checklist_done / CHECKLIST_TOTAL) * 100),
            },
            "common_categories": common_categories,
            "recent_scans": recent_scans,
            "recent_alerts": recent_alerts,
            "recommendations": recommendations,
        }
    except SQLAlchemyError as exc:
        logger.error("Dashboard summary error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to compute dashboard summary.")


@router.get("/badges")
def get_user_badges(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    try:
        attempts = list(db.scalars(select(QuizAttempt).where(QuizAttempt.user_id == current_user.id)).all())
        reports_count = int(db.scalar(select(func.count(ScamReport.id)).where(ScamReport.user_id == current_user.id)) or 0)
        lessons_done = int(
            db.scalar(
                select(func.count(UserLearningProgress.id)).where(
                    UserLearningProgress.user_id == current_user.id,
                    UserLearningProgress.completed.is_(True),
                )
            )
            or 0
        )
        checklist_done = int(
            db.scalar(
                select(func.count(SecurityChecklistItem.id)).where(
                    SecurityChecklistItem.user_id == current_user.id,
                    SecurityChecklistItem.completed.is_(True),
                )
            )
            or 0
        )
        max_score = max((float(a.score) for a in attempts), default=0.0)
        return [
            {"key": "first_quiz", "title": "Quiz Starter", "description": "Complete your first safety quiz.", "earned": len(attempts) >= 1},
            {"key": "quiz_ace", "title": "Phishing Defender", "description": "Score 80% or higher on a quiz.", "earned": max_score >= 80},
            {"key": "learner_3", "title": "Cyber Scholar", "description": "Complete 3+ awareness lessons.", "earned": lessons_done >= 3},
            {"key": "checklist_half", "title": "Hardened Account", "description": "Complete at least 5 security checklist tasks.", "earned": checklist_done >= 5},
            {"key": "checklist_all", "title": "Zero-Trust Champion", "description": "Complete all 10 security checklist tasks.", "earned": checklist_done >= 10},
            {"key": "reporter", "title": "Community Guardian", "description": "Submit a structured scam report.", "earned": reports_count >= 1},
        ]
    except SQLAlchemyError:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to load badges.")


@router.get("/preferences")
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        pref = db.get(UserPreference, current_user.id)
        if not pref:
            return {
                "country": "India",
                "email_alerts": True,
                "scam_alert_notifications": True,
                "share_anonymized_stats": False,
            }
        return {
            "country": pref.country,
            "email_alerts": bool(pref.email_alerts),
            "scam_alert_notifications": bool(pref.scam_alert_notifications),
            "share_anonymized_stats": bool(pref.share_anonymized_stats),
        }
    except SQLAlchemyError:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to load preferences.")


@router.put("/preferences")
def update_preferences(
    payload: PreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        pref = db.get(UserPreference, current_user.id)
        if not pref:
            pref = UserPreference(user_id=current_user.id, **payload.model_dump())
            db.add(pref)
        else:
            pref.country = payload.country
            pref.email_alerts = payload.email_alerts
            pref.scam_alert_notifications = payload.scam_alert_notifications
            pref.share_anonymized_stats = payload.share_anonymized_stats
        db.commit()
        return payload.model_dump()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to save preferences.")


@router.get("/export")
def export_account_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Export only the authenticated user's own data (never password hashes)."""
    try:
        reports = [
            {
                "id": r.id,
                "scam_type": r.scam_type,
                "website_url": r.website_url,
                "phone_number": r.phone_number,
                "incident_date": r.incident_date.isoformat(),
                "status": r.status,
                "description": r.description,
            }
            for r in db.scalars(select(ScamReport).where(ScamReport.user_id == current_user.id)).all()
        ]
        quizzes = [
            {
                "id": q.id,
                "total_questions": q.total_questions,
                "correct_answers": q.correct_answers,
                "score": float(q.score),
                "completed_at": q.completed_at.isoformat(),
            }
            for q in db.scalars(select(QuizAttempt).where(QuizAttempt.user_id == current_user.id)).all()
        ]
        return {
            "account": {
                "id": current_user.id,
                "full_name": current_user.full_name,
                "email": current_user.email,
                "role": current_user.role,
            },
            "scam_reports": reports,
            "quiz_attempts": quizzes,
        }
    except SQLAlchemyError:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to export account data.")


@router.delete("/delete")
def delete_account(
    payload: DeleteAccountRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if payload.confirmation.strip().upper() != "DELETE":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Type DELETE to confirm permanent account deletion.",
        )
    try:
        db.delete(current_user)
        db.commit()
        return {"message": "Your account and associated records have been permanently deleted."}
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to delete account.")
