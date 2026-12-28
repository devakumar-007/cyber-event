import logging
import re
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.core.security import get_current_user, require_admin
from app.models.enhancements import AdminAuditLog, PhoneReport
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Phone Number Reports"])


def normalize_phone(raw: str) -> str:
    return re.sub(r"\D+", "", raw)


class PhoneReportCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    phone_number: str = Field(..., min_length=6, max_length=30)
    country_code: str = Field(default="+91", max_length=8)
    category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=12, max_length=1500)


class PhoneStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["unverified", "under_review", "flagged", "dismissed"]


@router.post(
    "/api/phone-reports",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("phone_report", 15, 60))],
)
def submit_phone_report(
    payload: PhoneReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    norm = normalize_phone(payload.phone_number)
    if len(norm) < 7 or len(norm) > 15:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid phone number (7 to 15 digits).",
        )
    try:
        report = PhoneReport(
            user_id=current_user.id,
            phone_number=payload.phone_number.strip(),
            normalized_phone=norm,
            country_code=payload.country_code.strip() or "+91",
            category=payload.category.strip(),
            description=payload.description.strip(),
            status="unverified",
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        return {
            "id": report.id,
            "phone_number": report.phone_number,
            "normalized_phone": report.normalized_phone,
            "category": report.category,
            "status": report.status,
            "message": "Report submitted as unverified pending community/admin review.",
        }
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already submitted a report for this phone number.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Phone report save error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to submit phone report right now.",
        )


@router.get("/api/phone-reports/lookup")
def lookup_phone_number(
    number: str = Query(..., min_length=6, max_length=30),
    db: Session = Depends(get_db),
) -> dict:
    norm = normalize_phone(number)
    if len(norm) < 7:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter at least 7 digits to look up.",
        )
    try:
        rows = list(
            db.scalars(
                select(PhoneReport)
                .where(PhoneReport.normalized_phone == norm, PhoneReport.status != "dismissed")
                .order_by(PhoneReport.created_at.desc())
            ).all()
        )
        categories: dict[str, int] = {}
        for r in rows:
            categories[r.category] = categories.get(r.category, 0) + 1
        return {
            "normalized_phone": norm,
            "report_count": len(rows),
            "categories": categories,
            "statuses": list({r.status for r in rows}),
            "disclaimer": (
                "Community reports are unverified allegations. A report count does NOT prove "
                "a phone number is fraudulent — callers can also spoof legitimate numbers."
            ),
            "recent_reports": [
                {
                    "id": r.id,
                    "category": r.category,
                    "status": r.status,
                    "abuse_flags": r.abuse_flags,
                    "summary": r.description[:220],
                    "created_at": r.created_at.isoformat(),
                }
                for r in rows[:10]
            ],
        }
    except SQLAlchemyError as exc:
        logger.error("Phone lookup error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to look up phone reports right now.",
        )


@router.get("/api/phone-reports/top")
def top_reported_numbers(db: Session = Depends(get_db)) -> list[dict]:
    """Return aggregated phone report statistics without exposing reporter identities."""
    try:
        rows = db.execute(
            select(
                PhoneReport.normalized_phone,
                func.count(PhoneReport.id).label("report_count"),
                func.max(PhoneReport.category).label("top_category"),
                func.max(PhoneReport.created_at).label("last_reported"),
            )
            .where(PhoneReport.status != "dismissed")
            .group_by(PhoneReport.normalized_phone)
            .order_by(func.count(PhoneReport.id).desc())
            .limit(20)
        ).all()
        return [
            {
                "masked_phone": f"{'*' * max(len(r.normalized_phone) - 4, 4)}{r.normalized_phone[-4:]}",
                "normalized_phone": r.normalized_phone,
                "report_count": int(r.report_count),
                "top_category": r.top_category,
                "last_reported": r.last_reported.isoformat() if r.last_reported else None,
            }
            for r in rows
        ]
    except SQLAlchemyError as exc:
        logger.error("Top phone reports error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to load aggregated phone reports.",
        )


@router.post("/api/phone-reports/{report_id}/flag")
def flag_phone_report_abuse(
    report_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        report = db.get(PhoneReport, report_id)
        if not report:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
        report.abuse_flags += 1
        db.commit()
        return {"id": report.id, "abuse_flags": report.abuse_flags, "message": "Flagged for moderation."}
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Flag phone report error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to flag report.")


@router.patch("/api/admin/phone-reports/{report_id}/status")
def admin_update_phone_status(
    report_id: int,
    payload: PhoneStatusUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    try:
        report = db.get(PhoneReport, report_id)
        if not report:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
        report.status = payload.status
        db.add(
            AdminAuditLog(
                admin_user_id=admin.id,
                action="update_phone_report_status",
                target_type="phone_report",
                target_id=str(report_id),
                details=f"Set status to {payload.status}",
            )
        )
        db.commit()
        return {"id": report.id, "status": report.status}
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin phone status update error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to update status.")


@router.get("/api/admin/phone-reports")
def admin_list_phone_reports(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict]:
    try:
        rows = list(db.scalars(select(PhoneReport).order_by(PhoneReport.created_at.desc()).limit(100)).all())
        return [
            {
                "id": r.id,
                "phone_number": r.phone_number,
                "category": r.category,
                "description": r.description,
                "status": r.status,
                "abuse_flags": r.abuse_flags,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    except SQLAlchemyError as exc:
        logger.error("Admin phone list error: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to load phone reports.")
