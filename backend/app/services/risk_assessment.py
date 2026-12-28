"""Centralized, configurable, and explainable URL risk assessment engine.

Decision policy summary (application-defined bands, NOT official Google severities):
- 0–19:  low       ("Low Risk")
- 20–39: moderate  ("Moderate Risk")
- 40–59: medium    ("Medium Risk")
- 60–79: high      ("High Risk")
- 80–100: critical ("Critical Risk")

Assessment states:
- confirmed_threat  ("Confirmed Threat")
- suspicious        ("Suspicious — Additional Verification Recommended")
- no_known_threat   ("No Known Threat Detected")
- inconclusive      ("Inconclusive — Insufficient Evidence")
- scan_failed       ("Scan Failed — Retry Available")

Honesty guarantees:
- Empty threat-intel lookup NEVER returns 0/100 or claims a URL is "guaranteed safe".
- API errors/timeouts/missing keys return `risk_score=None` and `assessment_status="scan_failed"`.
- Heuristic warnings alone are capped at 74 (never falsely elevated to Critical 80+).
- Confirmed threat scores reflect actual threat types, match specificity, multi-threat count,
  and independent heuristic corroboration — never a flat hardcoded number for every match.
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal

AssessmentStatus = Literal[
    "confirmed_threat",
    "suspicious",
    "no_known_threat",
    "inconclusive",
    "scan_failed",
]

RiskLevel = Literal[
    "low",
    "moderate",
    "medium",
    "high",
    "critical",
    "unavailable",
]

ConfidenceLevel = Literal["high", "moderate", "low", "none"]

# Single central configuration for score bands (inclusive lower & upper bounds)
RISK_BANDS: tuple[tuple[int, int, RiskLevel, str], ...] = (
    (80, 100, "critical", "Critical Risk"),
    (60, 79, "high", "High Risk"),
    (40, 59, "medium", "Medium Risk"),
    (20, 39, "moderate", "Moderate Risk"),
    (0, 19, "low", "Low Risk"),
)

ASSESSMENT_STATUS_LABELS: dict[str, str] = {
    "confirmed_threat": "Confirmed Threat",
    "suspicious": "Suspicious — Additional Verification Recommended",
    "no_known_threat": "No Known Threat Detected",
    "inconclusive": "Inconclusive — Insufficient Evidence",
    "scan_failed": "Scan Failed — Retry Available",
}

THREAT_BASE_SCORES: dict[str, int] = {
    "MALWARE": 72,
    "SOCIAL_ENGINEERING": 70,
    "POTENTIALLY_HARMFUL_APPLICATION": 64,
    "UNWANTED_SOFTWARE": 58,
    "THREAT_TYPE_UNSPECIFIED": 52,
}

# Scoring policy tuning constants
CLEAN_LOOKUP_UNCERTAINTY_FLOOR = 8  # Never claim 0/100 "zero risk" from absence of listings
SUSPICIOUS_HEURISTIC_THRESHOLD = 40
INCONCLUSIVE_HEURISTIC_THRESHOLD = 25
HEURISTIC_ONLY_MAX_SCORE = 74  # Unconfirmed local heuristics never reach Critical (80+)
CONFIRMED_THREAT_MIN_HIGH = 70  # Malware/phishing matches are always High (60-79) or Critical (80-100)

ASSESSMENT_DISCLAIMER = (
    "Automated risk assessment combines external threat intelligence (Google Safe Browsing API v5) "
    "with secondary URL pattern heuristics. Risk bands (0–100) are application-defined indicators, "
    "not official Google severity levels. No automated scan can guarantee a website is completely safe."
)


@dataclass(frozen=True)
class HeuristicIndicator:
    code: str
    group: str
    title: str
    detail: str
    weight: int
    severity: Literal["low", "medium", "high"]


@dataclass(frozen=True)
class ThreatIntelFinding:
    status: Literal["threat_detected", "no_threat_found", "not_configured", "error", "legacy"]
    source: str = "Google Safe Browsing API v5"
    threat_types: list[str] = field(default_factory=list)
    threat_labels: list[str] = field(default_factory=list)
    matched_urls: list[str] = field(default_factory=list)
    direct_match: bool = False
    cache_duration: str | None = None
    cache_hit: bool = False
    checked_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    error_message: str | None = None


@dataclass(frozen=True)
class RiskAssessmentResult:
    assessment_status: AssessmentStatus
    status_label: str
    risk_level: RiskLevel
    risk_label: str
    risk_score: int | None
    confidence: ConfidenceLevel
    confidence_reason: str
    db_risk_level: Literal["safe", "suspicious", "unknown"]
    threat_intel: ThreatIntelFinding
    heuristic_score: int
    heuristic_indicators: list[HeuristicIndicator]
    reasons: list[str]
    recommendation: str
    disclaimer: str = ASSESSMENT_DISCLAIMER
    assessed_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


def classify_score_band(score: int | None) -> tuple[RiskLevel, str]:
    """Map a 0–100 score to the single central configurable risk band."""
    if score is None:
        return "unavailable", "Unavailable"
    clamped = max(0, min(100, int(score)))
    for low, high, level, label in RISK_BANDS:
        if low <= clamped <= high:
            return level, label
    return "unavailable", "Unavailable"


def deduplicate_indicators(
    indicators: list[HeuristicIndicator],
    group_caps: dict[str, int] | None = None,
) -> tuple[list[HeuristicIndicator], int]:
    """Remove duplicate indicator codes and apply per-group caps to avoid double-counting."""
    caps = group_caps or {
        "transport": 14,
        "length": 16,
        "host_anomaly": 30,
        "obfuscation": 28,
        "impersonation": 26,
        "shortener": 18,
        "keyword": 20,
        "download_risk": 26,
    }
    seen_codes: set[str] = set()
    group_totals: dict[str, int] = {}
    unique: list[HeuristicIndicator] = []
    total_score = 0

    for ind in indicators:
        if ind.code in seen_codes:
            continue
        seen_codes.add(ind.code)
        unique.append(ind)

        cap = caps.get(ind.group, 25)
        current_group = group_totals.get(ind.group, 0)
        allowed = max(0, min(ind.weight, cap - current_group))
        group_totals[ind.group] = current_group + allowed
        total_score += allowed

    return unique, min(total_score, 100)


def assess_url_risk(
    threat_intel: ThreatIntelFinding,
    raw_indicators: list[HeuristicIndicator],
) -> RiskAssessmentResult:
    """Combine validated threat-intel findings and heuristic indicators per policy."""
    indicators, heuristic_score = deduplicate_indicators(raw_indicators)
    independent_groups = {ind.group for ind in indicators}
    now_iso = datetime.now(timezone.utc).isoformat()

    # Case 1: Threat intelligence unavailable / error / not configured
    if threat_intel.status in ("error", "not_configured"):
        reasons = [
            threat_intel.error_message
            or "External threat intelligence lookup could not be completed."
        ]
        if heuristic_score >= SUSPICIOUS_HEURISTIC_THRESHOLD:
            reasons.append(
                f"Secondary heuristic analysis flagged {len(indicators)} suspicious indicator(s) "
                f"(heuristic score {heuristic_score}/100) while online verification was unavailable."
            )
            recommendation = (
                "Do NOT open this link or share credentials while online verification is unavailable — "
                "local pattern checks detected suspicious indicators. Retry when the service is reachable."
            )
            confidence: ConfidenceLevel = "low"
            confidence_reason = (
                "External threat intelligence failed; only local URL pattern heuristics completed."
            )
        elif heuristic_score > 0:
            reasons.append(
                f"Secondary heuristic analysis noted {len(indicators)} minor indicator(s) "
                f"(heuristic score {heuristic_score}/100). This does not verify safety."
            )
            recommendation = (
                "Online threat verification did not complete — do NOT assume this URL is safe. "
                "Retry the scan before trusting or opening the link."
            )
            confidence = "none"
            confidence_reason = "External threat intelligence lookup failed."
        else:
            recommendation = (
                "Online threat verification did not complete — do NOT assume this URL is safe. "
                "Retry the scan or verify the website through an official source."
            )
            confidence = "none"
            confidence_reason = "External threat intelligence lookup failed."

        return RiskAssessmentResult(
            assessment_status="scan_failed",
            status_label=ASSESSMENT_STATUS_LABELS["scan_failed"],
            risk_level="unavailable",
            risk_label="Unavailable (Scan Failed)",
            risk_score=None,
            confidence=confidence,
            confidence_reason=confidence_reason,
            db_risk_level="unknown",
            threat_intel=threat_intel,
            heuristic_score=heuristic_score,
            heuristic_indicators=indicators,
            reasons=reasons,
            recommendation=recommendation,
            assessed_at=now_iso,
        )

    # Case 2: Confirmed external threat match
    if threat_intel.status == "threat_detected":
        unique_types = list(dict.fromkeys(threat_intel.threat_types))
        base = max((THREAT_BASE_SCORES.get(t, 52) for t in unique_types), default=52)
        multi_bonus = 14 if len(unique_types) >= 3 else (8 if len(unique_types) == 2 else 0)
        direct_bonus = 4 if threat_intel.direct_match else 0
        # Independent heuristic corroboration contributes up to +15 without double-counting
        heuristic_corrob = round(min(heuristic_score, 60) * 0.25)

        raw_score = base + multi_bonus + direct_bonus + heuristic_corrob
        if any(t in {"MALWARE", "SOCIAL_ENGINEERING"} for t in unique_types):
            raw_score = max(raw_score, CONFIRMED_THREAT_MIN_HIGH)
        final_score = max(0, min(100, raw_score))
        level, label = classify_score_band(final_score)

        labels_str = ", ".join(threat_intel.threat_labels or unique_types) or "Listed threat"
        match_kind = "direct URL match" if threat_intel.direct_match else "host/path prefix match"
        reasons = [
            f"Google Safe Browsing API v5 confirmed a threat ({match_kind}): {labels_str}."
        ]
        if len(unique_types) > 1:
            reasons.append(f"Multiple distinct threat categories matched ({len(unique_types)} categories).")
        if heuristic_corrob > 0:
            reasons.append(
                f"Corroborated by {len(indicators)} independent heuristic indicator(s) "
                f"(heuristic score {heuristic_score}/100, +{heuristic_corrob} corroboration weight)."
            )

        return RiskAssessmentResult(
            assessment_status="confirmed_threat",
            status_label=ASSESSMENT_STATUS_LABELS["confirmed_threat"],
            risk_level=level,
            risk_label=label,
            risk_score=final_score,
            confidence="high",
            confidence_reason=(
                "Confirmed match returned by external threat intelligence "
                f"({threat_intel.source})."
            ),
            db_risk_level="suspicious",
            threat_intel=threat_intel,
            heuristic_score=heuristic_score,
            heuristic_indicators=indicators,
            reasons=reasons,
            recommendation=(
                "Do NOT open this website or enter passwords, OTPs, or payment details. "
                "Delete the message/link and report it if received unexpectedly."
            ),
            assessed_at=now_iso,
        )

    # Case 3: No threat match in external threat intel — evaluate carefully against heuristics
    if heuristic_score >= SUSPICIOUS_HEURISTIC_THRESHOLD or len(independent_groups) >= 3:
        # Conflicting evidence: clean external listing vs strong suspicious URL patterns
        capped_score = min(
            max(heuristic_score, SUSPICIOUS_HEURISTIC_THRESHOLD),
            HEURISTIC_ONLY_MAX_SCORE,
        )
        level, label = classify_score_band(capped_score)
        reasons = [
            f"{threat_intel.source} returned no currently listed threat for this URL.",
            (
                f"Conflicting signal: secondary heuristic analysis found {len(indicators)} "
                f"suspicious indicator(s) across {len(independent_groups)} category group(s) "
                f"(heuristic score {heuristic_score}/100)."
            ),
        ]
        return RiskAssessmentResult(
            assessment_status="suspicious",
            status_label=ASSESSMENT_STATUS_LABELS["suspicious"],
            risk_level=level,
            risk_label=label,
            risk_score=capped_score,
            confidence="moderate",
            confidence_reason=(
                "External lookup found no listing, but multiple suspicious URL patterns exist. "
                "Unconfirmed heuristic scores are capped below Critical (80+)."
            ),
            db_risk_level="suspicious",
            threat_intel=threat_intel,
            heuristic_score=heuristic_score,
            heuristic_indicators=indicators,
            reasons=reasons,
            recommendation=(
                "Treat this link as suspicious. Do not enter credentials or payment details; "
                "independently verify the domain through an official app or bookmark."
            ),
            assessed_at=now_iso,
        )

    if heuristic_score >= INCONCLUSIVE_HEURISTIC_THRESHOLD:
        score = min(heuristic_score + 4, 39)
        level, label = classify_score_band(score)
        reasons = [
            f"{threat_intel.source} returned no currently listed threat for this URL.",
            (
                f"Some URL pattern warnings were noted ({len(indicators)} indicator(s), "
                f"heuristic score {heuristic_score}/100), so evidence is inconclusive."
            ),
        ]
        return RiskAssessmentResult(
            assessment_status="inconclusive",
            status_label=ASSESSMENT_STATUS_LABELS["inconclusive"],
            risk_level=level,
            risk_label=label,
            risk_score=score,
            confidence="low",
            confidence_reason=(
                "No threat listing matched, yet moderate URL pattern anomalies prevent a clean low-risk classification."
            ),
            db_risk_level="unknown",
            threat_intel=threat_intel,
            heuristic_score=heuristic_score,
            heuristic_indicators=indicators,
            reasons=reasons,
            recommendation=(
                "Exercise caution and verify the sender independently before trusting this website."
            ),
            assessed_at=now_iso,
        )

    # No threat listed & minimal/no heuristic flags -> apply honest baseline uncertainty floor
    baseline_score = min(
        max(heuristic_score + CLEAN_LOOKUP_UNCERTAINTY_FLOOR, CLEAN_LOOKUP_UNCERTAINTY_FLOOR),
        24,
    )
    level, label = classify_score_band(baseline_score)
    reasons = [
        f"{threat_intel.source} found no currently listed threats for this URL at lookup time."
    ]
    if heuristic_score > 0:
        reasons.append(
            f"Minor secondary heuristic indicator(s) noted ({len(indicators)} item(s), "
            f"heuristic score {heuristic_score}/100)."
        )
    else:
        reasons.append(
            "Baseline residual score reflects inherent uncertainty: newly created or unlisted "
            "phishing sites may not yet appear in threat-intelligence databases."
        )

    return RiskAssessmentResult(
        assessment_status="no_known_threat",
        status_label=ASSESSMENT_STATUS_LABELS["no_known_threat"],
        risk_level=level,
        risk_label=label,
        risk_score=baseline_score,
        confidence="moderate",
        confidence_reason=(
            f"No threat match returned by {threat_intel.source} and few/no heuristic flags detected. "
            "Absence of a match does not guarantee safety."
        ),
        db_risk_level="safe",
        threat_intel=threat_intel,
        heuristic_score=heuristic_score,
        heuristic_indicators=indicators,
        reasons=reasons,
        recommendation=(
            "No known threat was detected, though no automated scan guarantees a website is safe. "
            "Verify unfamiliar domains independently before sharing passwords, OTPs, or payment details."
        ),
        assessed_at=now_iso,
    )
