"""Authenticated scanner endpoints for Email, SMS, QR payloads, and Leakage text.

Privacy rule: Never persists raw pasted email/SMS/PII/secret content to MySQL.
Only stores anonymized scan metadata (`scan_type`, `risk_level`, `risk_score`, `summary_label`).
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.core.security import get_current_user
from app.models.enhancements import ScanActivityLog
from app.models.user import User
from app.services.scam_detectors import (
    analyze_email,
    analyze_sms,
    inspect_leakage_text,
    inspect_qr_destination,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/scanners", tags=["Security Scanners"])


class EmailScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sender: str = Field(default="", max_length=255)
    subject: str = Field(default="", max_length=300)
    body: str = Field(..., min_length=5, max_length=15000)


class SmsScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sender_id: str = Field(default="", max_length=80)
    message: str = Field(..., min_length=3, max_length=5000)


class QrInspectRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decoded_payload: str = Field(..., min_length=1, max_length=2048)


class LeakageTextRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    content: str = Field(..., min_length=1, max_length=50000)


def _log_scan(
    db: Session,
    user_id: int,
    scan_type: str,
    risk_level: str,
    risk_score: int | None,
    summary_label: str,
) -> None:
    try:
        db.add(
            ScanActivityLog(
                user_id=user_id,
                scan_type=scan_type,
                risk_level=risk_level,
                risk_score=risk_score,
                summary_label=summary_label[:180],
            )
        )
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.warning("Scan activity log write skipped: %s", exc.__class__.__name__)


@router.post("/email", dependencies=[Depends(rate_limit("scan_email", 30, 60))])
def scan_email(
    payload: EmailScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    result = analyze_email(payload.sender, payload.subject, payload.body)
    _log_scan(
        db,
        current_user.id,
        "email",
        result["risk_level"],
        result["risk_score"],
        f"Email scan ({len(result['indicators'])} indicators)",
    )
    return result


@router.post("/sms", dependencies=[Depends(rate_limit("scan_sms", 30, 60))])
def scan_sms(
    payload: SmsScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    result = analyze_sms(payload.sender_id, payload.message)
    _log_scan(
        db,
        current_user.id,
        "sms",
        result["risk_level"],
        result["risk_score"],
        f"SMS scan ({len(result['indicators'])} indicators)",
    )
    return result


@router.post("/qr-inspect", dependencies=[Depends(rate_limit("scan_qr", 30, 60))])
def scan_qr_payload(
    payload: QrInspectRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    result = inspect_qr_destination(payload.decoded_payload)
    _log_scan(
        db,
        current_user.id,
        "qr",
        result["risk_level"],
        result["risk_score"],
        f"QR payload ({result['payload_type']})",
    )
    return result


@router.post("/leakage-text", dependencies=[Depends(rate_limit("scan_leakage", 30, 60))])
def scan_leakage_text(
    payload: LeakageTextRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    result = inspect_leakage_text(payload.content)
    _log_scan(
        db,
        current_user.id,
        "leakage",
        result["risk_level"],
        result["risk_score"],
        f"Text leakage check ({result['total_matches']} matches)",
    )
    return result


@router.get("/recent")
def recent_scan_activity(
    limit: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    try:
        rows = list(
            db.scalars(
                select(ScanActivityLog)
                .where(ScanActivityLog.user_id == current_user.id)
                .order_by(ScanActivityLog.created_at.desc(), ScanActivityLog.id.desc())
                .limit(limit)
            ).all()
        )
        return [
            {
                "id": r.id,
                "scan_type": r.scan_type,
                "risk_level": r.risk_level,
                "risk_score": r.risk_score,
                "summary_label": r.summary_label,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch recent scans: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to load recent scanner activity.",
        )
