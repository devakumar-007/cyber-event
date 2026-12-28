from datetime import datetime, timedelta, timezone
import json
import logging
import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.core.security import get_current_user
from app.core.ssrf import inspect_ssrf_risk
from app.models.enhancements import ScanActivityLog
from app.models.url_analysis import UrlAnalysis
from app.models.user import User
from app.schemas.url_analysis import (
    HeuristicIndicatorResponse,
    UrlAnalysisHistoryResponse,
    UrlAnalysisRequest,
    UrlAnalysisResponse,
)
from app.services.risk_assessment import (
    ASSESSMENT_DISCLAIMER,
    ASSESSMENT_STATUS_LABELS,
    RiskAssessmentResult,
    ThreatIntelFinding,
    assess_url_risk,
    classify_score_band,
)
from app.services.safe_browsing import (
    check_url_with_safe_browsing,
    format_threat_label,
)
from app.services.url_analyzer import (
    collect_heuristic_indicators,
    validate_and_normalize_url,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/url-analysis", tags=["URL Analysis"])

DUPLICATE_HISTORY_WINDOW = timedelta(minutes=5)


def _is_valid_int_score(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and 0 <= value <= 100


def _serialize_assessment(assessment: RiskAssessmentResult) -> str:
    return json.dumps(
        {
            "assessment_status": assessment.assessment_status,
            "status_label": assessment.status_label,
            "risk_level": assessment.risk_level,
            "risk_label": assessment.risk_label,
            "risk_score": assessment.risk_score,
            "confidence": assessment.confidence,
            "confidence_reason": assessment.confidence_reason,
            "threat_intel_status": assessment.threat_intel.status,
            "threat_intel_source": assessment.threat_intel.source,
            "threat_types": assessment.threat_intel.threat_types,
            "direct_match": assessment.threat_intel.direct_match,
            "cache_duration": assessment.threat_intel.cache_duration,
            "cache_hit": assessment.threat_intel.cache_hit,
            "checked_at": assessment.threat_intel.checked_at,
            "heuristic_score": assessment.heuristic_score,
            "heuristic_indicators": [
                f"{ind.title}: {ind.detail}" for ind in assessment.heuristic_indicators
            ],
            "heuristic_details": [
                {
                    "code": ind.code,
                    "group": ind.group,
                    "title": ind.title,
                    "detail": ind.detail,
                    "weight": ind.weight,
                    "severity": ind.severity,
                }
                for ind in assessment.heuristic_indicators
            ],
            "reasons": assessment.reasons,
            "recommendation": assessment.recommendation,
        }
    )


def _record_to_response(
    record: UrlAnalysis, deduplicated: bool = False
) -> UrlAnalysisResponse:
    # Safe defaults for legacy records
    assessment_status = "inconclusive"
    status_label = ASSESSMENT_STATUS_LABELS["inconclusive"]
    risk_level = "unavailable"
    risk_label = "Unavailable"
    risk_score: int | None = record.risk_score if _is_valid_int_score(record.risk_score) else None
    confidence = "low"
    confidence_reason = "Legacy scan record created before unified risk scoring."
    threat_intel_status = "legacy"
    threat_intel_source = "Google Safe Browsing API v5"
    threat_types: list[str] = []
    direct_match = False
    cache_duration: str | None = None
    cache_hit = False
    checked_at: str | None = record.analyzed_at.isoformat() if record.analyzed_at else None
    heuristic_score = record.risk_score if _is_valid_int_score(record.risk_score) else 0
    heuristic_indicators: list[str] = []
    heuristic_details: list[HeuristicIndicatorResponse] = []
    reasons: list[str] = ["Legacy scan record — re-scan to apply the latest scoring policy."]
    recommendation = "Re-scan this URL for an updated threat-intelligence assessment."

    if record.analysis_reason:
        try:
            meta = json.loads(record.analysis_reason)
            if isinstance(meta, dict):
                raw_status = meta.get("assessment_status")
                raw_level = str(meta.get("risk_level", "unknown")).lower()

                if raw_status in ASSESSMENT_STATUS_LABELS:
                    assessment_status = raw_status
                    status_label = ASSESSMENT_STATUS_LABELS[raw_status]
                elif raw_level == "dangerous":
                    assessment_status = "confirmed_threat"
                    status_label = ASSESSMENT_STATUS_LABELS["confirmed_threat"]
                elif raw_level == "scan_failed":
                    assessment_status = "scan_failed"
                    status_label = ASSESSMENT_STATUS_LABELS["scan_failed"]
                elif raw_level == "low":
                    assessment_status = "no_known_threat"
                    status_label = ASSESSMENT_STATUS_LABELS["no_known_threat"]
                elif raw_level in {"medium", "high"}:
                    assessment_status = "suspicious"
                    status_label = ASSESSMENT_STATUS_LABELS["suspicious"]

                if "risk_score" in meta:
                    risk_score = meta["risk_score"] if _is_valid_int_score(meta["risk_score"]) else None
                if raw_level in {"low", "moderate", "medium", "high", "critical", "unavailable"}:
                    risk_level = raw_level
                    _, risk_label = classify_score_band(risk_score)
                    if risk_level == "unavailable":
                        risk_label = "Unavailable (Scan Failed)"
                else:
                    risk_level, risk_label = classify_score_band(risk_score)
                    if assessment_status == "scan_failed":
                        risk_level = "unavailable"
                        risk_label = "Unavailable (Scan Failed)"

                if meta.get("confidence") in {"high", "moderate", "low", "none"}:
                    confidence = meta["confidence"]
                if isinstance(meta.get("confidence_reason"), str):
                    confidence_reason = meta["confidence_reason"]
                if meta.get("threat_intel_status") in {
                    "threat_detected",
                    "no_threat_found",
                    "not_configured",
                    "error",
                    "legacy",
                }:
                    threat_intel_status = meta["threat_intel_status"]
                if isinstance(meta.get("threat_intel_source"), str):
                    threat_intel_source = meta["threat_intel_source"]
                if isinstance(meta.get("threat_types"), list):
                    threat_types = [str(t) for t in meta["threat_types"]]
                direct_match = bool(meta.get("direct_match", False))
                if isinstance(meta.get("cache_duration"), str):
                    cache_duration = meta["cache_duration"]
                cache_hit = bool(meta.get("cache_hit", False))
                if isinstance(meta.get("checked_at"), str):
                    checked_at = meta["checked_at"]
                if _is_valid_int_score(meta.get("heuristic_score")):
                    heuristic_score = meta["heuristic_score"]
                if isinstance(meta.get("heuristic_indicators"), list):
                    heuristic_indicators = [str(h) for h in meta["heuristic_indicators"]]
                if isinstance(meta.get("heuristic_details"), list):
                    for d in meta["heuristic_details"]:
                        if isinstance(d, dict) and {"code", "group", "title", "detail", "weight", "severity"} <= set(d.keys()):
                            heuristic_details.append(HeuristicIndicatorResponse(**d))
                if isinstance(meta.get("reasons"), list):
                    reasons = [str(r) for r in meta["reasons"]]
                if isinstance(meta.get("recommendation"), str):
                    recommendation = meta["recommendation"]
        except (ValueError, TypeError):
            reasons = [record.analysis_reason]

    return UrlAnalysisResponse(
        id=record.id,
        submitted_url=record.submitted_url,
        assessment_status=assessment_status,
        status_label=status_label,
        risk_level=risk_level,
        risk_label=risk_label,
        risk_score=risk_score,
        confidence=confidence,
        confidence_reason=confidence_reason,
        threat_intel_status=threat_intel_status,
        threat_intel_source=threat_intel_source,
        threat_types=threat_types,
        threat_labels=[format_threat_label(t) for t in threat_types],
        direct_match=direct_match,
        cache_duration=cache_duration,
        cache_hit=cache_hit,
        checked_at=checked_at,
        heuristic_score=heuristic_score,
        heuristic_indicators=heuristic_indicators,
        heuristic_details=heuristic_details,
        reasons=reasons,
        recommendation=recommendation,
        disclaimer=ASSESSMENT_DISCLAIMER,
        deduplicated=deduplicated,
        analyzed_at=record.analyzed_at,
    )


def _find_recent_duplicate(
    db: Session,
    user_id: int,
    normalized_url: str,
    assessment_status: str,
) -> UrlAnalysis | None:
    """Avoid cluttering history with duplicate consecutive scans within 5 minutes."""
    cutoff = datetime.now(timezone.utc) - DUPLICATE_HISTORY_WINDOW
    recent = db.scalar(
        select(UrlAnalysis)
        .where(
            UrlAnalysis.user_id == user_id,
            UrlAnalysis.submitted_url == normalized_url,
            UrlAnalysis.analyzed_at >= cutoff.replace(tzinfo=None),
        )
        .order_by(UrlAnalysis.analyzed_at.desc(), UrlAnalysis.id.desc())
        .limit(1)
    )
    if not recent or not recent.analysis_reason:
        return None
    try:
        meta = json.loads(recent.analysis_reason)
        if isinstance(meta, dict) and meta.get("assessment_status") == assessment_status:
            return recent
    except (ValueError, TypeError):
        return None
    return None


@router.post(
    "",
    response_model=UrlAnalysisResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Analyze URL with centralized risk scoring + Google Safe Browsing API v5",
    dependencies=[Depends(rate_limit("url_analysis", 30, 60))],
    responses={
        401: {"description": "Authentication required"},
        422: {"description": "Invalid, malformed, or blocked SSRF URL"},
        429: {"description": "Rate limit exceeded"},
        503: {"description": "Database service unavailable"},
    },
)
def analyze_url(
    payload: UrlAnalysisRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UrlAnalysisResponse:
    """Validate URL, block SSRF targets, run threat-intel + heuristics, and score centrally."""
    try:
        normalized = validate_and_normalize_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    ssrf_warnings = inspect_ssrf_risk(normalized)
    if ssrf_warnings:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Blocked unsafe URL target: {ssrf_warnings[0]}",
        )

    # Component A: External Threat Intelligence (never visits URL)
    sb_result = check_url_with_safe_browsing(normalized)
    threat_finding = ThreatIntelFinding(
        status=sb_result.status,
        source="Google Safe Browsing API v5",
        threat_types=sb_result.threat_types,
        threat_labels=[format_threat_label(t) for t in sb_result.threat_types],
        matched_urls=sb_result.matched_urls,
        direct_match=sb_result.direct_match,
        cache_duration=sb_result.cache_duration,
        cache_hit=sb_result.cache_hit,
        checked_at=sb_result.checked_at,
        error_message=sb_result.error_message,
    )

    # Component B: Secondary Conservative Heuristics (deduplicated & capped)
    indicators = collect_heuristic_indicators(normalized)

    # Centralized decision policy
    assessment = assess_url_risk(threat_finding, indicators)

    # Deduplicate consecutive identical scans within 5 minutes
    try:
        duplicate = _find_recent_duplicate(
            db, current_user.id, normalized, assessment.assessment_status
        )
        if duplicate is not None:
            return _record_to_response(duplicate, deduplicated=True)

        # MySQL `risk_score` column is NOT NULL TINYINT UNSIGNED; failed scans keep `risk_score: null` in JSON
        db_score = assessment.risk_score if assessment.risk_score is not None else 0

        record = UrlAnalysis(
            user_id=current_user.id,
            submitted_url=normalized,
            risk_level=assessment.db_risk_level,
            risk_score=db_score,
            analysis_reason=_serialize_assessment(assessment),
        )
        db.add(record)
        db.add(
            ScanActivityLog(
                user_id=current_user.id,
                scan_type="url",
                risk_level=assessment.risk_level,
                risk_score=assessment.risk_score,
                summary_label=f"URL: {assessment.status_label}",
            )
        )
        db.commit()
        db.refresh(record)
        return _record_to_response(record, deduplicated=False)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid URL analysis data or constraint violation.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Failed to save URL analysis: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to store URL analysis at this time.",
        )


@router.get(
    "/history",
    response_model=UrlAnalysisHistoryResponse,
    summary="Get authenticated user's paginated URL scan history",
    responses={
        401: {"description": "Authentication required"},
        503: {"description": "Database service unavailable"},
    },
)
def get_url_analysis_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UrlAnalysisHistoryResponse:
    """Return paginated URL analysis history strictly scoped to the current user."""
    try:
        total = int(
            db.scalar(
                select(func.count(UrlAnalysis.id)).where(
                    UrlAnalysis.user_id == current_user.id
                )
            )
            or 0
        )
        offset = (page - 1) * page_size
        stmt = (
            select(UrlAnalysis)
            .where(UrlAnalysis.user_id == current_user.id)
            .order_by(UrlAnalysis.analyzed_at.desc(), UrlAnalysis.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        records = list(db.scalars(stmt).all())
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return UrlAnalysisHistoryResponse(
            items=[_record_to_response(record) for record in records],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch URL history: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve URL analysis history at this time.",
        )
