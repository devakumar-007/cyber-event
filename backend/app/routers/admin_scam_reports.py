import logging
import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.scam_report import ScamReport
from app.models.user import User
from app.schemas.scam_report import (
    AdminScamReportListResponse,
    AdminScamReportResponse,
    ScamReportStatusUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter(
    prefix="/api/admin/scam-reports",
    tags=["Admin Scam Reports"],
    dependencies=[Depends(require_admin)],
)


def _to_admin_response(
    report: ScamReport, reporter_name: str | None
) -> AdminScamReportResponse:
    return AdminScamReportResponse(
        id=report.id,
        user_id=report.user_id,
        scam_type=report.scam_type,
        website_url=report.website_url,
        phone_number=report.phone_number,
        description=report.description,
        incident_date=report.incident_date,
        status=report.status,
        created_at=report.created_at,
        reporter_name=reporter_name,
    )


@router.get(
    "",
    response_model=AdminScamReportListResponse,
    summary="List all scam reports with filtering and pagination (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        503: {"description": "Database service unavailable"},
    },
)
def admin_list_scam_reports(
    report_status: str | None = Query(
        default=None, alias="status", pattern="^(pending|reviewed|resolved)$"
    ),
    scam_type: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
) -> AdminScamReportListResponse:
    """Return filtered, paginated scam reports and platform status summary counts."""
    try:
        # Global status summary counts for dashboard KPIs
        counts_rows = db.execute(
            select(ScamReport.status, func.count(ScamReport.id)).group_by(
                ScamReport.status
            )
        ).all()
        summary = {"total": 0, "pending": 0, "reviewed": 0, "resolved": 0}
        for row_status, row_count in counts_rows:
            if row_status in summary:
                summary[row_status] = int(row_count)
            summary["total"] += int(row_count)

        filters = []
        if report_status:
            filters.append(ScamReport.status == report_status)
        if scam_type:
            filters.append(ScamReport.scam_type == scam_type.strip())
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    ScamReport.scam_type.ilike(pattern),
                    ScamReport.description.ilike(pattern),
                    ScamReport.website_url.ilike(pattern),
                    ScamReport.phone_number.ilike(pattern),
                    User.full_name.ilike(pattern),
                )
            )

        count_stmt = select(func.count(ScamReport.id)).join(
            User, ScamReport.user_id == User.id
        )
        if filters:
            count_stmt = count_stmt.where(*filters)
        total = int(db.scalar(count_stmt) or 0)

        offset = (page - 1) * page_size
        list_stmt = (
            select(ScamReport, User.full_name)
            .join(User, ScamReport.user_id == User.id)
            .order_by(ScamReport.created_at.desc(), ScamReport.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        if filters:
            list_stmt = list_stmt.where(*filters)

        rows = db.execute(list_stmt).all()
        items = [_to_admin_response(report, name) for report, name in rows]
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return AdminScamReportListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
            summary=summary,
        )
    except SQLAlchemyError as exc:
        logger.error("Admin list scam reports failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve scam reports at this time.",
        )


@router.get(
    "/{report_id}",
    response_model=AdminScamReportResponse,
    summary="Get full scam report details (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        404: {"description": "Report not found"},
    },
)
def admin_get_scam_report(
    report_id: int,
    db: Session = Depends(get_db),
) -> AdminScamReportResponse:
    """Return full details for any scam report (admin users only)."""
    try:
        row = db.execute(
            select(ScamReport, User.full_name)
            .join(User, ScamReport.user_id == User.id)
            .where(ScamReport.id == report_id)
        ).first()
    except SQLAlchemyError as exc:
        logger.error("Admin get report %s failed: %s", report_id, exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve report details at this time.",
        )
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scam report not found.",
        )
    report, reporter_name = row
    return _to_admin_response(report, reporter_name)


@router.patch(
    "/{report_id}/status",
    response_model=AdminScamReportResponse,
    summary="Update scam report review status (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        404: {"description": "Report not found"},
        422: {"description": "Invalid status value"},
    },
)
def admin_update_scam_report_status(
    report_id: int,
    payload: ScamReportStatusUpdate,
    db: Session = Depends(get_db),
) -> AdminScamReportResponse:
    """Update a scam report status to pending, reviewed, or resolved (admin only)."""
    try:
        row = db.execute(
            select(ScamReport, User.full_name)
            .join(User, ScamReport.user_id == User.id)
            .where(ScamReport.id == report_id)
        ).first()
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Scam report not found.",
            )
        report, reporter_name = row
        report.status = payload.status
        db.commit()
        db.refresh(report)
        return _to_admin_response(report, reporter_name)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Admin update report status failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update scam report status at this time.",
        )
