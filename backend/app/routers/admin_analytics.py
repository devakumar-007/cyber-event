from collections import Counter, defaultdict
from datetime import date, datetime, time, timezone
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.models.quiz_attempt import QuizAttempt
from app.models.scam_report import ScamReport
from app.models.url_analysis import UrlAnalysis
from app.models.user import User
from app.schemas.admin import (
    AdminOverviewAnalytics,
    QuizPerformanceAnalytics,
    ScamReportAnalytics,
    TimeSeriesPoint,
    UrlAnalyticsResponse,
)
from app.services.url_analyzer import deserialize_analysis_metadata

logger = logging.getLogger(__name__)
router = APIRouter(
    prefix="/api/admin/analytics",
    tags=["Admin Analytics"],
    dependencies=[Depends(require_admin)],
)


def _date_bounds(
    start_date: date | None, end_date: date | None
) -> tuple[datetime | None, datetime | None]:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date cannot be later than end_date.",
        )
    start_dt = (
        datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        if start_date
        else None
    )
    end_dt = (
        datetime.combine(end_date, time.max, tzinfo=timezone.utc)
        if end_date
        else None
    )
    return start_dt, end_dt


def _build_series(counter: Counter[str]) -> list[TimeSeriesPoint]:
    return [
        TimeSeriesPoint(date=day, count=counter[day])
        for day in sorted(counter.keys())
    ]


@router.get(
    "/overview",
    response_model=AdminOverviewAnalytics,
    summary="Get platform-wide summary KPI counts (Admin only)",
)
def analytics_overview(db: Session = Depends(get_db)) -> AdminOverviewAnalytics:
    """Return live aggregated platform totals from MySQL."""
    try:
        total_users = int(db.scalar(select(func.count(User.id))) or 0)
        total_urls = int(db.scalar(select(func.count(UrlAnalysis.id))) or 0)
        total_attempts = int(db.scalar(select(func.count(QuizAttempt.id))) or 0)

        status_rows = db.execute(
            select(ScamReport.status, func.count(ScamReport.id)).group_by(
                ScamReport.status
            )
        ).all()
        by_status = {"pending": 0, "reviewed": 0, "resolved": 0}
        total_reports = 0
        for st, count in status_rows:
            c = int(count)
            total_reports += c
            if st in by_status:
                by_status[st] = c

        return AdminOverviewAnalytics(
            total_users=total_users,
            total_scam_reports=total_reports,
            pending_scam_reports=by_status["pending"],
            reviewed_scam_reports=by_status["reviewed"],
            resolved_scam_reports=by_status["resolved"],
            total_urls_analyzed=total_urls,
            total_quiz_attempts=total_attempts,
        )
    except SQLAlchemyError as exc:
        logger.error("Overview analytics error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to compute overview analytics right now.",
        )


@router.get(
    "/scam-reports",
    response_model=ScamReportAnalytics,
    summary="Get scam report breakdown and timeline (Admin only)",
)
def analytics_scam_reports(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
) -> ScamReportAnalytics:
    """Aggregate scam reports by status, category, and submission date."""
    start_dt, end_dt = _date_bounds(start_date, end_date)
    try:
        stmt = select(ScamReport)
        if start_dt is not None:
            stmt = stmt.where(ScamReport.created_at >= start_dt)
        if end_dt is not None:
            stmt = stmt.where(ScamReport.created_at <= end_dt)
        rows = list(db.scalars(stmt).all())

        by_status: dict[str, int] = {"pending": 0, "reviewed": 0, "resolved": 0}
        by_category: dict[str, int] = defaultdict(int)
        by_day: Counter[str] = Counter()

        for report in rows:
            if report.status in by_status:
                by_status[report.status] += 1
            by_category[report.scam_type] += 1
            by_day[report.created_at.strftime("%Y-%m-%d")] += 1

        return ScamReportAnalytics(
            total=len(rows),
            by_status=by_status,
            by_category=dict(sorted(by_category.items())),
            over_time=_build_series(by_day),
        )
    except SQLAlchemyError as exc:
        logger.error("Scam analytics error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to compute scam report analytics right now.",
        )


@router.get(
    "/url-analysis",
    response_model=UrlAnalyticsResponse,
    summary="Get URL risk distribution and activity over time (Admin only)",
)
def analytics_url_analysis(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
) -> UrlAnalyticsResponse:
    """Aggregate URL analysis counts by low/medium/high/unknown risk levels."""
    start_dt, end_dt = _date_bounds(start_date, end_date)
    try:
        stmt = select(UrlAnalysis)
        if start_dt is not None:
            stmt = stmt.where(UrlAnalysis.analyzed_at >= start_dt)
        if end_dt is not None:
            stmt = stmt.where(UrlAnalysis.analyzed_at <= end_dt)
        rows = list(db.scalars(stmt).all())

        counts = {"low": 0, "medium": 0, "high": 0, "unknown": 0}
        by_day: Counter[str] = Counter()

        for row in rows:
            level, _reasons, _rec = deserialize_analysis_metadata(
                row.analysis_reason, row.risk_level, row.risk_score
            )
            counts[level if level in counts else "unknown"] += 1
            by_day[row.analyzed_at.strftime("%Y-%m-%d")] += 1

        return UrlAnalyticsResponse(
            total=len(rows),
            low_risk=counts["low"],
            medium_risk=counts["medium"],
            high_risk=counts["high"],
            unknown=counts["unknown"],
            over_time=_build_series(by_day),
        )
    except SQLAlchemyError as exc:
        logger.error("URL analytics error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to compute URL analysis analytics right now.",
        )


@router.get(
    "/quiz-performance",
    response_model=QuizPerformanceAnalytics,
    summary="Get aggregated quiz performance analytics (Admin only)",
)
def analytics_quiz_performance(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
) -> QuizPerformanceAnalytics:
    """Return aggregate quiz scores and participation without exposing individual histories."""
    start_dt, end_dt = _date_bounds(start_date, end_date)
    try:
        stmt = select(QuizAttempt)
        if start_dt is not None:
            stmt = stmt.where(QuizAttempt.completed_at >= start_dt)
        if end_dt is not None:
            stmt = stmt.where(QuizAttempt.completed_at <= end_dt)
        rows = list(db.scalars(stmt).all())

        distribution = {
            "0-39%": 0,
            "40-59%": 0,
            "60-79%": 0,
            "80-100%": 0,
        }
        by_day: Counter[str] = Counter()
        participants: set[int] = set()
        scores: list[float] = []

        for attempt in rows:
            score_val = float(attempt.score)
            scores.append(score_val)
            participants.add(attempt.user_id)
            by_day[attempt.completed_at.strftime("%Y-%m-%d")] += 1

            if score_val >= 80:
                distribution["80-100%"] += 1
            elif score_val >= 60:
                distribution["60-79%"] += 1
            elif score_val >= 40:
                distribution["40-59%"] += 1
            else:
                distribution["0-39%"] += 1

        avg_score = round(sum(scores) / len(scores), 2) if scores else 0.0
        max_score = round(max(scores), 2) if scores else 0.0

        return QuizPerformanceAnalytics(
            total_attempts=len(rows),
            unique_participants=len(participants),
            average_score=avg_score,
            highest_score=max_score,
            score_distribution=distribution,
            over_time=_build_series(by_day),
        )
    except SQLAlchemyError as exc:
        logger.error("Quiz analytics error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to compute quiz analytics right now.",
        )
