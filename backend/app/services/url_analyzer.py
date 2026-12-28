"""Pure, conservative, explainable heuristic URL indicator analyzer.

Safety guarantees:
- Never visits, fetches, pings, or opens submitted URLs.
- Never performs DNS lookups or executes scripts.
- Emits structured `HeuristicIndicator` entries deduplicated by code and capped per group.
- Never treats HTTPS as proof of safety or any single weak flag as malicious certainty.
"""

from dataclasses import dataclass, field
import ipaddress
import json
import re
from urllib.parse import urlparse

from app.services.risk_assessment import (
    HeuristicIndicator,
    deduplicate_indicators,
)

MAX_URL_LENGTH = 2048

URL_SHORTENERS = frozenset(
    {
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "goo.gl",
        "is.gd",
        "ow.ly",
        "rb.gy",
        "cutt.ly",
        "shorturl.at",
        "tiny.cc",
        "buff.ly",
        "rebrand.ly",
        "bl.ink",
        "lnkd.in",
    }
)

SUSPICIOUS_KEYWORDS = (
    "login",
    "signin",
    "verify",
    "verification",
    "secure",
    "update",
    "account",
    "kyc",
    "otp",
    "bank",
    "refund",
    "prize",
    "winner",
    "urgent",
    "suspended",
    "unlock",
    "wallet",
    "upi",
    "claim",
    "password",
    "bonus",
    "gift",
    "reward",
    "confirm",
)

BRAND_IMPERSONATION_NAMES = (
    "paypal",
    "google",
    "microsoft",
    "apple",
    "amazon",
    "flipkart",
    "hdfcbank",
    "hdfc",
    "icici",
    "sbi",
    "paytm",
    "phonepe",
    "netflix",
    "instagram",
    "whatsapp",
)

UNCOMMON_OR_ABUSED_TLDS = frozenset(
    {
        "tk",
        "ml",
        "ga",
        "cf",
        "gq",
        "top",
        "xyz",
        "click",
        "loan",
        "work",
        "zip",
        "mov",
        "buzz",
    }
)

SUSPICIOUS_EXTENSIONS = (".exe", ".apk", ".scr", ".bat", ".cmd", ".ps1", ".vbs", ".msi")

HEURISTIC_DISCLAIMER = (
    "Heuristic analysis only: This score reflects automated URL pattern checks "
    "and cannot prove a website is safe or definitively malicious."
)

CONTROL_CHAR_RE = re.compile(r"[\x00-\x1f\x7f\s]")
HOST_LABEL_RE = re.compile(r"^(?!-)[a-z0-9-]{1,63}(?<!-)$", re.IGNORECASE)


@dataclass(frozen=True)
class UrlAnalysisResult:
    normalized_url: str
    risk_level: str
    db_risk_level: str
    risk_score: int
    reasons: list[str]
    recommendation: str
    indicators: list[HeuristicIndicator] = field(default_factory=list)


def validate_and_normalize_url(raw_url: str) -> str:
    """Validate URL syntax strictly and normalize consistently without changing meaning."""
    cleaned = raw_url.strip()
    if not cleaned:
        raise ValueError("URL cannot be empty.")
    if len(cleaned) > MAX_URL_LENGTH:
        raise ValueError(f"URL exceeds maximum allowed length of {MAX_URL_LENGTH} characters.")
    if CONTROL_CHAR_RE.search(cleaned):
        raise ValueError("URL must not contain whitespace or control characters.")

    parsed = urlparse(cleaned)
    scheme = parsed.scheme.lower()
    if scheme not in {"http", "https"}:
        raise ValueError("Only http:// and https:// URLs are supported.")

    if not parsed.netloc:
        raise ValueError("URL must include a valid host name.")

    hostname = parsed.hostname
    if not hostname:
        raise ValueError("URL host could not be parsed.")

    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError("URL contains an invalid port number.") from exc
    if port is not None and not (1 <= port <= 65535):
        raise ValueError("URL port must be between 1 and 65535.")

    hostname_lower = hostname.lower().rstrip(".")
    is_ip = _is_ip_address(hostname_lower)
    if not is_ip and hostname_lower != "localhost":
        if "." not in hostname_lower or ".." in hostname_lower:
            raise ValueError("URL host must be a valid domain name or IP address.")
        labels = hostname_lower.split(".")
        if not all(HOST_LABEL_RE.match(label) for label in labels):
            raise ValueError("URL domain contains invalid characters or formatting.")

    # Preserve userinfo so deceptive `@` tricks stay visible to heuristic inspection
    userinfo = ""
    if "@" in parsed.netloc:
        userinfo = parsed.netloc.rsplit("@", 1)[0] + "@"
    host_display = f"[{hostname_lower}]" if ":" in hostname_lower else hostname_lower
    # Drop default ports (:80 for http, :443 for https) for clean deduplication
    default_port = (scheme == "http" and port == 80) or (scheme == "https" and port == 443)
    port_part = "" if port is None or default_port else f":{port}"
    path = parsed.path or ""
    if path == "/":
        path = ""
    query = f"?{parsed.query}" if parsed.query else ""
    return f"{scheme}://{userinfo}{host_display}{port_part}{path}{query}"


def _is_ip_address(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def collect_heuristic_indicators(normalized_url: str) -> list[HeuristicIndicator]:
    """Collect structured, explainable URL indicators without fetching the URL."""
    parsed = urlparse(normalized_url)
    scheme = parsed.scheme.lower()
    hostname = (parsed.hostname or "").lower()
    path_lower = parsed.path.lower()
    query_lower = parsed.query.lower()
    combined_lower = normalized_url.lower()

    indicators: list[HeuristicIndicator] = []

    # 1. Transport scheme (weak standalone indicator)
    if scheme == "http":
        indicators.append(
            HeuristicIndicator(
                code="insecure_http",
                group="transport",
                title="Unencrypted HTTP Scheme",
                detail=(
                    "Uses unencrypted HTTP instead of HTTPS. Note that HTTPS alone also does not "
                    "guarantee a site is legitimate."
                ),
                weight=14,
                severity="low",
            )
        )

    # 2. URL length
    if len(normalized_url) > 120:
        indicators.append(
            HeuristicIndicator(
                code="url_very_long",
                group="length",
                title="Unusually Long URL",
                detail=f"URL is {len(normalized_url)} characters long, which can conceal deceptive paths.",
                weight=16,
                severity="medium",
            )
        )
    elif len(normalized_url) > 75:
        indicators.append(
            HeuristicIndicator(
                code="url_moderately_long",
                group="length",
                title="Moderately Long URL",
                detail=f"URL is {len(normalized_url)} characters long; verify the true domain carefully.",
                weight=8,
                severity="low",
            )
        )

    # 3. IP-based host
    if _is_ip_address(hostname):
        indicators.append(
            HeuristicIndicator(
                code="ip_literal_host",
                group="host_anomaly",
                title="IP Address Used as Host",
                detail="Uses a raw IP address instead of a recognizable domain name.",
                weight=28,
                severity="high",
            )
        )

    # 4. Obfuscation & redirect patterns
    if "@" in parsed.netloc:
        indicators.append(
            HeuristicIndicator(
                code="userinfo_at_trick",
                group="obfuscation",
                title="Deceptive '@' in URL Authority",
                detail="Contains an '@' symbol before the host, often used to obscure the true destination.",
                weight=24,
                severity="high",
            )
        )

    if "//" in parsed.path or "http://" in query_lower or "https://" in query_lower or "redirect=" in query_lower:
        indicators.append(
            HeuristicIndicator(
                code="embedded_redirect",
                group="obfuscation",
                title="Embedded Redirect Pattern",
                detail="Contains repeated '//', embedded URL, or redirect parameter in the path/query.",
                weight=14,
                severity="medium",
            )
        )

    encoded_matches = re.findall(r"%[0-9a-f]{2}", combined_lower)
    if len(encoded_matches) >= 4:
        indicators.append(
            HeuristicIndicator(
                code="heavy_url_encoding",
                group="obfuscation",
                title="Heavy Percent Encoding",
                detail=f"Contains {len(encoded_matches)} encoded sequences that can mask URL parameters.",
                weight=12,
                severity="medium",
            )
        )

    # 5. Executable download risk
    if any(path_lower.endswith(ext) for ext in SUSPICIOUS_EXTENSIONS):
        indicators.append(
            HeuristicIndicator(
                code="executable_extension",
                group="download_risk",
                title="Executable or Installer Extension",
                detail="URL path ends with an executable/APK installer extension that increases download risk.",
                weight=26,
                severity="high",
            )
        )

    # 6. Domain structure & impersonation patterns
    if not _is_ip_address(hostname) and hostname != "localhost":
        labels = hostname.split(".")
        tld = labels[-1]
        base_domain = ".".join(labels[-2:]) if len(labels) >= 2 else hostname
        subdomains = ".".join(labels[:-2]) if len(labels) > 2 else ""

        if len(labels) >= 4:
            indicators.append(
                HeuristicIndicator(
                    code="deep_subdomains",
                    group="host_anomaly",
                    title="Unusual Subdomain Depth",
                    detail=f"Uses {len(labels) - 2} subdomain levels, a common tactic in lookalike URLs.",
                    weight=14,
                    severity="medium",
                )
            )

        if any(label.startswith("xn--") for label in labels):
            indicators.append(
                HeuristicIndicator(
                    code="punycode_idn",
                    group="impersonation",
                    title="Punycode (IDN) Encoding",
                    detail="Contains 'xn--' Punycode labels that can mimic trusted brand characters.",
                    weight=24,
                    severity="high",
                )
            )

        # Brand name appearing inside subdomain or lookalike hyphenated domain (not the official base domain)
        impersonated = [
            b for b in BRAND_IMPERSONATION_NAMES
            if (b in subdomains) or (b in labels[-2] and labels[-2] != b and "-" in labels[-2])
        ]
        if impersonated:
            indicators.append(
                HeuristicIndicator(
                    code="brand_impersonation_pattern",
                    group="impersonation",
                    title="Possible Brand Impersonation Pattern",
                    detail=(
                        f"Contains brand term '{impersonated[0]}' inside a subdomain or modified domain "
                        f"('{base_domain}'). Verify ownership carefully."
                    ),
                    weight=24,
                    severity="high",
                )
            )

        if hostname.count("-") >= 3:
            indicators.append(
                HeuristicIndicator(
                    code="excessive_hyphens",
                    group="host_anomaly",
                    title="Multiple Hyphens in Domain",
                    detail="Domain contains 3 or more hyphens, typical of hastily created lookalike domains.",
                    weight=10,
                    severity="low",
                )
            )

        if re.search(r"\d{4,}", hostname):
            indicators.append(
                HeuristicIndicator(
                    code="long_digit_run",
                    group="host_anomaly",
                    title="Long Numeric Sequence in Domain",
                    detail="Domain includes 4+ consecutive digits, uncommon for official services.",
                    weight=8,
                    severity="low",
                )
            )

        if tld in UNCOMMON_OR_ABUSED_TLDS:
            indicators.append(
                HeuristicIndicator(
                    code="abused_tld",
                    group="host_anomaly",
                    title=f"High-Abuse Top-Level Domain (.{tld})",
                    detail=f"Uses '.{tld}', which frequently appears in short-lived or low-trust campaigns.",
                    weight=12,
                    severity="medium",
                )
            )

        if hostname in URL_SHORTENERS or base_domain in URL_SHORTENERS:
            indicators.append(
                HeuristicIndicator(
                    code="url_shortener",
                    group="shortener",
                    title="URL Shortening Service",
                    detail="Masks the true destination website until expanded or visited.",
                    weight=18,
                    severity="medium",
                )
            )

    # 7. Sensitive/urgency keywords (weak alone, strictly capped)
    matched_keywords = sorted(
        {
            kw
            for kw in SUSPICIOUS_KEYWORDS
            if re.search(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])", combined_lower)
        }
    )
    if matched_keywords:
        sample = ", ".join(matched_keywords[:5])
        pts = min(len(matched_keywords) * 6, 18)
        indicators.append(
            HeuristicIndicator(
                code="sensitive_keywords",
                group="keyword",
                title="Sensitive / Urgency Keywords",
                detail=(
                    f"Contains keyword(s) ({sample}). Keywords alone never confirm a scam, "
                    "especially on legitimate login pages."
                ),
                weight=pts,
                severity="medium" if len(matched_keywords) >= 2 else "low",
            )
        )

    return indicators


def analyze_url_heuristics(raw_url: str) -> UrlAnalysisResult:
    """Backward-compatible wrapper returning deduplicated heuristic score and reasons."""
    normalized = validate_and_normalize_url(raw_url)
    indicators, final_score = deduplicate_indicators(collect_heuristic_indicators(normalized))
    reasons = [f"{ind.title}: {ind.detail}" for ind in indicators] or [
        "No suspicious URL pattern indicators detected by local heuristics."
    ]

    if final_score >= 60:
        risk_level = "high"
        db_risk_level = "suspicious"
        rec = "Avoid opening this link or entering credentials. Verify independently."
    elif final_score >= 40:
        risk_level = "medium"
        db_risk_level = "suspicious"
        rec = "Proceed with caution and verify the domain via an official source."
    elif final_score >= 20:
        risk_level = "moderate"
        db_risk_level = "unknown"
        rec = "Review minor warnings before interacting with this website."
    else:
        risk_level = "low"
        db_risk_level = "safe"
        rec = "No major URL pattern warnings noted; verify unfamiliar domains independently."

    return UrlAnalysisResult(
        normalized_url=normalized,
        risk_level=risk_level,
        db_risk_level=db_risk_level,
        risk_score=final_score,
        reasons=reasons,
        recommendation=rec,
        indicators=indicators,
    )


def deserialize_analysis_metadata(
    raw_reason: str | None, db_risk_level: str, risk_score: int
) -> tuple[str, list[str], str]:
    """Map stored `analysis_reason` JSON cleanly for Admin URL Analytics."""
    if raw_reason:
        try:
            parsed = json.loads(raw_reason)
            if isinstance(parsed, dict) and isinstance(parsed.get("reasons"), list):
                raw_level = str(parsed.get("risk_level", "unknown")).lower()
                if raw_level in {"critical", "high", "dangerous"}:
                    level = "high"
                elif raw_level in {"medium", "moderate"}:
                    level = "medium"
                elif raw_level == "low":
                    level = "low"
                else:
                    level = "unknown"
                reasons = [str(r) for r in parsed["reasons"]]
                recommendation = str(
                    parsed.get(
                        "recommendation",
                        "Use caution and verify the website independently.",
                    )
                )
                return level, reasons, recommendation
        except (ValueError, TypeError):
            return (
                _fallback_risk_level(db_risk_level, risk_score),
                [raw_reason],
                "Use caution and verify the website independently.",
            )

    return (
        _fallback_risk_level(db_risk_level, risk_score),
        ["No detailed analysis indicators recorded."],
        "Use caution and verify the website independently.",
    )


def _fallback_risk_level(db_risk_level: str, risk_score: int) -> str:
    if db_risk_level == "unknown":
        return "unknown"
    if risk_score >= 60:
        return "high"
    if risk_score >= 20:
        return "medium"
    return "low"
