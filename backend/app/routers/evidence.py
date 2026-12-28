"""Secure evidence upload endpoints attached to user-owned scam reports."""

import hashlib
import logging
from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.enhancements import ReportEvidenceFile
from app.models.scam_report import ScamReport
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/scam-reports", tags=["Report Evidence"])

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".pdf", ".txt"}
ALLOWED_MIMES = {"image/png", "image/jpeg", "application/pdf", "text/plain"}


def _verify_magic_bytes(ext: str, content: bytes) -> bool:
    if ext == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if ext in {".jpg", ".jpeg"}:
        return content.startswith(b"\xff\xd8\xff")
    if ext == ".pdf":
        return content.startswith(b"%PDF-")
    if ext == ".txt":
        return b"\x00" not in content[:1024]
    return False


@router.post("/{report_id}/evidence", status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    report_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    report = db.get(ScamReport, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scam report not found.")
    if report.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to attach evidence to this report.")

    original_name = Path(file.filename or "evidence").name[:200]
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS or (file.content_type and file.content_type not in ALLOWED_MIMES):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Allowed evidence formats: PNG, JPG, PDF, TXT only.",
        )

    data = await file.read(settings.MAX_EVIDENCE_BYTES + 1)
    if not data:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Uploaded file is empty.")
    if len(data) > settings.MAX_EVIDENCE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Evidence file exceeds the 5 MB limit.",
        )
    if not _verify_magic_bytes(ext, data):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="File content does not match the declared format.",
        )

    sha256_hash = hashlib.sha256(data).hexdigest()
    stored_name = f"{uuid.uuid4().hex}{ext}"

    try:
        settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        dest = settings.UPLOAD_DIR / stored_name
        dest.write_bytes(data)

        record = ReportEvidenceFile(
            report_id=report.id,
            user_id=current_user.id,
            stored_filename=stored_name,
            original_filename=original_name,
            mime_type=file.content_type or "application/octet-stream",
            size_bytes=len(data),
            sha256_hash=sha256_hash,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return {
            "id": record.id,
            "report_id": record.report_id,
            "original_filename": record.original_filename,
            "mime_type": record.mime_type,
            "size_bytes": record.size_bytes,
            "sha256_hash": record.sha256_hash,
            "created_at": record.created_at.isoformat(),
        }
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Evidence metadata save failed: %s", exc.__class__.__name__)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Unable to store evidence metadata.")


@router.get("/{report_id}/evidence")
def list_evidence(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    report = db.get(ScamReport, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scam report not found.")
    if report.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this report's evidence.")
    rows = list(db.scalars(select(ReportEvidenceFile).where(ReportEvidenceFile.report_id == report_id)).all())
    return [
        {
            "id": r.id,
            "original_filename": r.original_filename,
            "mime_type": r.mime_type,
            "size_bytes": r.size_bytes,
            "sha256_hash": r.sha256_hash,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]
