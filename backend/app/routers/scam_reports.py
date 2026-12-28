import logging
import math

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.scam_report import ScamReport
from app.models.user import User
from app.schemas.scam_report import (
    ScamReportCreate,
    ScamReportPageResponse,
    ScamReportResponse,
    ScamReportStatusUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/scam-reports", tags=["Scam Reports"])


@router.post(
    "",
    response_model=ScamReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a new scam report (Authenticated)",
    responses={
        401: {"description": "Authentication required"},
        422: {"description": "Validation failed"},
        503: {"description": "Database service unavailable"},
    },
)
def create_scam_report(
    payload: ScamReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScamReport:
    """Validate and persist a scam report owned by the authenticated user (status='pending')."""
    try:
        report = ScamReport(
            user_id=current_user.id,
            scam_type=payload.scam_type,
            website_url=payload.website_url,
            phone_number=payload.phone_number,
            description=payload.description,
            incident_date=payload.incident_date,
            status="pending",
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        return report
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report data or constraint violation.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to create scam report: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to save scam report at this time.",
        )


@router.get(
    "/my-reports",
    response_model=ScamReportPageResponse,
    summary="List the authenticated user's own scam reports (paginated)",
    responses={
        401: {"description": "Authentication required"},
        503: {"description": "Database service unavailable"},
    },
)
def list_my_reports(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScamReportPageResponse:
    """Return paginated reports belonging strictly to the authenticated user, newest first."""
    try:
        total = db.scalar(
            select(func.count(ScamReport.id)).where(
                ScamReport.user_id == current_user.id
            )
        ) or 0
        offset = (page - 1) * page_size
        stmt = (
            select(ScamReport)
            .where(ScamReport.user_id == current_user.id)
            .order_by(ScamReport.created_at.desc(), ScamReport.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        items = list(db.scalars(stmt).all())
        total_pages = math.ceil(total / page_size) if total > 0 else 1
        return ScamReportPageResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch user reports: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve your reports at this time.",
        )


@router.get(
    "/my-reports/{report_id}",
    response_model=ScamReportResponse,
    summary="Get a single report owned by the authenticated user",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Cannot access another user's report"},
        404: {"description": "Report not found"},
    },
)
def get_my_report_detail(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScamReport:
    """Return report details only if owned by the current user (or admin)."""
    try:
        report = db.get(ScamReport, report_id)
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch report %s: %s", report_id, exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve report at this time.",
        )
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scam report not found.",
        )
    if report.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this report.",
        )
    return report


@router.get(
    "",
    response_model=list[ScamReportResponse],
    summary="List scam reports (own reports for users, all for admins)",
    responses={401: {"description": "Authentication required"}},
)
def list_scam_reports(
    report_status: str | None = Query(
        default=None, alias="status", pattern="^(pending|reviewed|resolved)$"
    ),
    scam_type: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ScamReport]:
    """Return all reports for admins, or only the authenticated user's own reports."""
    try:
        stmt = select(ScamReport).order_by(
            ScamReport.created_at.desc(), ScamReport.id.desc()
        )
        if current_user.role != "admin":
            stmt = stmt.where(ScamReport.user_id == current_user.id)
        if report_status:
            stmt = stmt.where(ScamReport.status == report_status)
        if scam_type:
            stmt = stmt.where(ScamReport.scam_type == scam_type.strip())
        stmt = stmt.offset(offset).limit(limit)
        return list(db.scalars(stmt).all())
    except SQLAlchemyError as exc:
        logger.error("Failed to list scam reports: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve scam reports at this time.",
        )


@router.patch(
    "/{report_id}/status",
    response_model=ScamReportResponse,
    summary="Update scam report status (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        404: {"description": "Report not found"},
    },
)
def update_scam_report_status(
    report_id: int,
    payload: ScamReportStatusUpdate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ScamReport:
    """Allow admin users only to review or resolve scam reports."""
    try:
        report = db.get(ScamReport, report_id)
        if report is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Scam report not found.",
            )
        report.status = payload.status
        db.commit()
        db.refresh(report)
        return report
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to update report status: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update scam report status at this time.",
        )


@router.delete(
    "/{report_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete scam report (Admin only)",
    responses={
        401: {"description": "Authentication required"},
        403: {"description": "Admin role required"},
        404: {"description": "Report not found"},
    },
)
def delete_scam_report(
    report_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    """Allow admin users only to delete scam reports."""
    try:
        report = db.get(ScamReport, report_id)
        if report is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Scam report not found.",
            )
        db.delete(report)
        db.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to delete scam report: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to delete scam report at this time.",
        )
