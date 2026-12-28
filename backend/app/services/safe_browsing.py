"""Real Google Safe Browsing API v5 (`urls:search`) threat intelligence client.

Reference:
  https://developers.google.com/safe-browsing/reference/rest/v5/urls/search

Guarantees:
- Reads API key exclusively from backend environment variables.
- Requests JSON explicitly via `alt=json` (v5 defaults to protobuf otherwise).
- Guards against non-dict JSON payloads, timeouts, auth failures, and HTTP 429.
- Never logs API keys or treats errors as clean results.
- Preserves lookup timestamp, direct-match flag, and `cacheDuration`.
"""

from dataclasses import dataclass
from datetime import datetime, timezone
import logging
import re
import time
from urllib.parse import urlparse

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

SAFE_BROWSING_V5_ENDPOINT = "https://safebrowsing.googleapis.com/v5/urls:search"

THREAT_LABELS: dict[str, str] = {
    "MALWARE": "Malware",
    "SOCIAL_ENGINEERING": "Social Engineering (Phishing / Deception)",
    "POTENTIALLY_HARMFUL_APPLICATION": "Potentially Harmful Application",
    "UNWANTED_SOFTWARE": "Unwanted Software",
    "THREAT_TYPE_UNSPECIFIED": "Unspecified Threat",
}

_DURATION_RE = re.compile(r"^(\d+(?:\.\d+)?)s$")
_result_cache: dict[str, tuple[float, "SafeBrowsingLookupResult"]] = {}


@dataclass(frozen=True)
class SafeBrowsingLookupResult:
    status: str  # "threat_detected" | "no_threat_found" | "not_configured" | "error"
    threat_types: list[str]
    matched_urls: list[str]
    direct_match: bool = False
    cache_duration: str | None = None
    cache_hit: bool = False
    checked_at: str = ""
    error_message: str | None = None


def _parse_duration_seconds(duration_str: str | None) -> float:
    if not duration_str:
        return 0.0
    match = _DURATION_RE.match(duration_str.strip())
    if not match:
        return 0.0
    try:
        return max(0.0, float(match.group(1)))
    except ValueError:
        return 0.0


def _strip_scheme_for_compare(url: str) -> str:
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower()
    path = parsed.path or ""
    query = f"?{parsed.query}" if parsed.query else ""
    return f"{host}{path}{query}".rstrip("/")


def format_threat_label(threat_type: str) -> str:
    return THREAT_LABELS.get(threat_type, threat_type.replace("_", " ").title())


def clear_cache() -> None:
    """Clear in-memory Safe Browsing TTL cache (useful in automated tests)."""
    _result_cache.clear()


def check_url_with_safe_browsing(url: str) -> SafeBrowsingLookupResult:
    """Query Google Safe Browsing API v5 `urls:search` for the normalized URL."""
    now_iso = datetime.now(timezone.utc).isoformat()
    api_key = settings.GOOGLE_SAFE_BROWSING_API_KEY
    if not api_key or api_key in {
        "your_google_safe_browsing_api_key",
        "replace_with_your_api_key",
    }:
        return SafeBrowsingLookupResult(
            status="not_configured",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message=(
                "GOOGLE_SAFE_BROWSING_API_KEY is not configured in backend/.env. "
                "Online threat lookup could not be executed."
            ),
        )

    now_mono = time.monotonic()
    cached = _result_cache.get(url)
    if cached and cached[0] > now_mono:
        c = cached[1]
        return SafeBrowsingLookupResult(
            status=c.status,
            threat_types=list(c.threat_types),
            matched_urls=list(c.matched_urls),
            direct_match=c.direct_match,
            cache_duration=c.cache_duration,
            cache_hit=True,
            checked_at=c.checked_at,
            error_message=c.error_message,
        )

    try:
        with httpx.Client(timeout=settings.SAFE_BROWSING_TIMEOUT_SECONDS) as client:
            response = client.get(
                SAFE_BROWSING_V5_ENDPOINT,
                params={"key": api_key, "urls": url, "alt": "json"},
                headers={"Accept": "application/json"},
            )
    except httpx.TimeoutException:
        logger.warning("Safe Browsing v5 request timed out.")
        return SafeBrowsingLookupResult(
            status="error",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message="Google Safe Browsing API request timed out. Please retry.",
        )
    except httpx.RequestError as exc:
        logger.warning("Safe Browsing v5 network error: %s", exc.__class__.__name__)
        return SafeBrowsingLookupResult(
            status="error",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message="Unable to reach Google Safe Browsing API (network error).",
        )

    if response.status_code != 200:
        logger.warning("Safe Browsing v5 returned HTTP %s", response.status_code)
        if response.status_code in (401, 403):
            msg = (
                f"Google Safe Browsing API authentication failed (HTTP {response.status_code}). "
                "Check GOOGLE_SAFE_BROWSING_API_KEY and confirm Safe Browsing API is enabled."
            )
        elif response.status_code == 429:
            msg = "Google Safe Browsing API rate limit exceeded (HTTP 429). Please retry shortly."
        else:
            msg = f"Google Safe Browsing API returned an unexpected status (HTTP {response.status_code})."
        return SafeBrowsingLookupResult(
            status="error",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message=msg,
        )

    try:
        payload = response.json()
    except ValueError:
        return SafeBrowsingLookupResult(
            status="error",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message="Invalid JSON response received from Google Safe Browsing API.",
        )

    if not isinstance(payload, dict):
        return SafeBrowsingLookupResult(
            status="error",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message="Unexpected response schema from Google Safe Browsing API.",
        )

    threats = payload.get("threats") or []
    if not isinstance(threats, list):
        return SafeBrowsingLookupResult(
            status="error",
            threat_types=[],
            matched_urls=[],
            checked_at=now_iso,
            error_message="Malformed threats list received from Google Safe Browsing API.",
        )

    cache_duration = payload.get("cacheDuration")
    submitted_key = _strip_scheme_for_compare(url)

    detected_types: list[str] = []
    matched_urls: list[str] = []
    direct_match = False

    for entry in threats:
        if not isinstance(entry, dict):
            continue
        matched_url = entry.get("url")
        if isinstance(matched_url, str):
            if matched_url not in matched_urls:
                matched_urls.append(matched_url)
            if _strip_scheme_for_compare(matched_url) == submitted_key:
                direct_match = True
        for t in entry.get("threatTypes") or []:
            if isinstance(t, str) and t not in detected_types:
                detected_types.append(t)

    result = SafeBrowsingLookupResult(
        status="threat_detected" if detected_types else "no_threat_found",
        threat_types=detected_types,
        matched_urls=matched_urls,
        direct_match=direct_match,
        cache_duration=cache_duration if isinstance(cache_duration, str) else None,
        cache_hit=False,
        checked_at=now_iso,
    )

    ttl = _parse_duration_seconds(result.cache_duration)
    if ttl > 0:
        _result_cache[url] = (now_mono + ttl, result)

    return result
