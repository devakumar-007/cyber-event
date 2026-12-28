"""Explainable rule-based analyzers for Email scams, SMS scams, QR destinations,
and privacy-safe local personal data leakage text checks.

Safety guarantees:
- Never visits, fetches, or opens extracted links or executes attachments.
- Masks sensitive values in leakage reports by default.
- Never claims automated analysis guarantees safety.
"""

import re
from urllib.parse import urlparse

from app.core.ssrf import inspect_ssrf_risk
from app.services.safe_browsing import check_url_with_safe_browsing, format_threat_label
from app.services.url_analyzer import (
    URL_SHORTENERS,
    analyze_url_heuristics,
    validate_and_normalize_url,
)

URL_EXTRACT_RE = re.compile(r"https?://[^\s<>\"')]+", re.IGNORECASE)
EMAIL_ADDR_RE = re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")

FREE_MAIL_DOMAINS = frozenset(
    {
        "gmail.com",
        "yahoo.com",
        "outlook.com",
        "hotmail.com",
        "proton.me",
        "protonmail.com",
        "mail.com",
        "rediffmail.com",
    }
)

BRAND_IMPERSONATION_TERMS = (
    "sbi",
    "hdfc",
    "icici",
    "axis",
    "kotak",
    "pnb",
    "paytm",
    "phonepe",
    "gpay",
    "upi",
    "npci",
    "rbi",
    "income tax",
    "amazon",
    "flipkart",
    "fedex",
    "dhl",
    "bluedart",
    "paypal",
    "microsoft",
    "apple",
    "google",
    "netflix",
    "whatsapp",
    "instagram",
    "police",
    "cbi",
    "customs",
    "telecom",
    "trai",
)

URGENCY_PATTERNS = [
    (r"\b(urgent|immediately|right away|within \d+\s*(hours?|hrs?|minutes?|mins?))\b", "High-pressure urgency language", 16),
    (r"\b(account (will be |has been )?(blocked|suspended|frozen|closed|locked))\b", "Threat of account suspension or block", 22),
    (r"\b(final warning|last notice|legal action|arrest warrant|digital arrest)\b", "Intimidation or legal threat tactic", 26),
    (r"\b(act now|limited time|expires? (today|tonight|soon))\b", "Artificial deadline pressure", 12),
]

CREDENTIAL_OR_PAYMENT_PATTERNS = [
    (r"\b(otp|one[- ]time password|verification code)\b", "Mentions OTP / verification code", 22),
    (r"\b(upi pin|mpin|cvv|card number|atm pin|net ?banking password)\b", "Requests sensitive banking credentials/PIN", 32),
    (r"\b(update kyc|verify kyc|kyc (expired|pending)|pan update)\b", "KYC update / PAN verification lure", 24),
    (r"\b(send money|pay fee|registration fee|processing fee|security deposit|gift card|crypto)\b", "Upfront payment or gift card request", 24),
    (r"\b(click (the |this )?(link|below)|download (the )?(app|apk|attachment))\b", "Prompts user to click a link or install an attachment", 16),
    (r"\b(anydesk|teamviewer|rustdesk|quicksupport|screen ?shar)\b", "Requests remote-access app installation", 30),
]

PRIZE_OR_JOB_PATTERNS = [
    (r"\b(congratulations|you (have )?won|lottery|jackpot|lucky draw|free gift|cashback)\b", "Too-good-to-be-true prize or reward claim", 22),
    (r"\b(part[- ]?time job|work from home|daily (income|earning)|like videos|rate hotels|telegram task)\b", "Common task/job scam phrasing", 24),
    (r"\b(guaranteed return|double your money|risk[- ]?free profit|vip investment)\b", "Unrealistic investment return promise", 26),
    (r"\b(customs parcel|held at customs|unclaimed package|delivery failed)\b", "Courier/customs impersonation lure", 20),
]


def _classify_risk(score: int) -> str:
    if score >= 65:
        return "high"
    if score >= 35:
        return "medium"
    return "low"


def _inspect_embedded_urls(urls: list[str]) -> tuple[int, list[dict], list[str]]:
    """Inspect up to 5 embedded URLs safely without visiting them."""
    unique_urls = list(dict.fromkeys(urls))[:5]
    findings: list[dict] = []
    reasons: list[str] = []
    url_score = 0

    for raw in unique_urls:
        ssrf_warnings = inspect_ssrf_risk(raw)
        if ssrf_warnings:
            url_score += 22
            findings.append({"url": raw, "risk_level": "high", "warnings": ssrf_warnings})
            reasons.append(f"Suspicious or unsafe embedded link detected: {ssrf_warnings[0]}")
            continue

        try:
            h = analyze_url_heuristics(raw)
            parsed = urlparse(h.normalized_url)
            host = (parsed.hostname or "").lower()
            warnings = list(h.reasons)
            if any(host == s or host.endswith(f".{s}") for s in URL_SHORTENERS):
                url_score += 18
                warnings.insert(0, "Shortened URL masks the true destination domain.")
            if h.risk_score >= 30:
                url_score += 20
                reasons.append(f"Embedded link scored {h.risk_score}/100 on URL heuristic checks.")
            elif h.risk_score >= 15:
                url_score += 8
            findings.append(
                {
                    "url": h.normalized_url,
                    "risk_level": h.risk_level,
                    "warnings": warnings[:4],
                }
            )
        except ValueError:
            url_score += 12
            findings.append({"url": raw, "risk_level": "medium", "warnings": ["Malformed URL format."]})
            reasons.append("Contains a malformed URL.")

    return min(url_score, 40), findings, reasons


def analyze_email(sender: str, subject: str, body: str) -> dict:
    """Analyze pasted email headers/content for phishing and scam indicators."""
    combined = f"{sender}\n{subject}\n{body}".lower()
    score = 0
    indicators: list[dict] = []

    def add_indicator(category: str, message: str, weight: int, severity: str) -> None:
        nonlocal score
        score += weight
        indicators.append({"category": category, "message": message, "severity": severity})

    # Sender inspection
    sender_clean = sender.strip().lower()
    sender_emails = EMAIL_ADDR_RE.findall(sender_clean)
    mentioned_brands = [b for b in BRAND_IMPERSONATION_TERMS if b in combined]
    if sender_emails:
        domain = sender_emails[0].split("@", 1)[1]
        if domain in FREE_MAIL_DOMAINS and mentioned_brands:
            add_indicator(
                "Impersonation",
                f"Sender uses free email domain '{domain}' while referencing organization/brand '{mentioned_brands[0].upper()}'.",
                26,
                "high",
            )
        if any(ch.isdigit() for ch in domain.split(".")[0]) and len(domain) > 12:
            add_indicator(
                "Sender Anomaly",
                f"Sender domain '{domain}' contains unusual digits typical of lookalike accounts.",
                14,
                "medium",
            )
    elif sender_clean:
        add_indicator(
            "Sender Format",
            "Sender field does not contain a valid email address; verify headers before trusting.",
            10,
            "low",
        )

    for pattern, label, pts in URGENCY_PATTERNS:
        if re.search(pattern, combined, re.IGNORECASE):
            add_indicator("Urgency Tactics", label, pts, "high" if pts >= 20 else "medium")

    for pattern, label, pts in CREDENTIAL_OR_PAYMENT_PATTERNS:
        if re.search(pattern, combined, re.IGNORECASE):
            add_indicator("Suspicious Request", label, pts, "high" if pts >= 22 else "medium")

    for pattern, label, pts in PRIZE_OR_JOB_PATTERNS:
        if re.search(pattern, combined, re.IGNORECASE):
            add_indicator("Lure Pattern", label, pts, "high" if pts >= 22 else "medium")

    if re.search(r"\b(dear (customer|user|sir/madam|valued member|account holder))\b", combined):
        add_indicator(
            "Generic Greeting",
            "Uses a generic greeting rather than your real name, common in mass phishing emails.",
            10,
            "low",
        )

    if re.search(r"\.(exe|apk|zip|scr|bat|js|vbs|xlsm|docm)\b", combined):
        add_indicator(
            "Risky Attachment Mention",
            "References an executable, archive, or macro-enabled file format.",
            22,
            "high",
        )

    urls = URL_EXTRACT_RE.findall(body)
    url_pts, url_findings, url_reasons = _inspect_embedded_urls(urls)
    if url_pts > 0:
        for r in url_reasons:
            add_indicator("Embedded Links", r, 0, "high")
        score += url_pts

    final_score = min(score, 100)
    risk_level = _classify_risk(final_score)

    if not indicators:
        indicators.append(
            {
                "category": "Pattern Check",
                "message": "No obvious phishing or scam phrases matched automated rules.",
                "severity": "low",
            }
        )

    recommendations = (
        [
            "Do NOT click any links or download attachments from this email.",
            "Do NOT share OTPs, passwords, PINs, or banking information.",
            "Verify the request by navigating directly to the organization's official website or calling a verified number.",
            "Mark the message as phishing/spam in your email client and report financial attempts to 1930 (India) or cybercrime.gov.in.",
        ]
        if risk_level in {"high", "medium"}
        else [
            "Still double-check the sender's exact email address before replying.",
            "Avoid opening unexpected attachments or entering credentials via emailed links.",
            "Remember automated text analysis cannot guarantee an email is completely safe.",
        ]
    )

    return {
        "risk_score": final_score,
        "risk_level": risk_level,
        "indicators": indicators,
        "extracted_urls": url_findings,
        "recommendations": recommendations,
        "disclaimer": (
            "Automated heuristic email analysis cannot guarantee an email is safe. "
            "Never open suspicious links or execute untrusted attachments."
        ),
    }


def analyze_sms(sender_id: str, message: str) -> dict:
    """Analyze pasted SMS/WhatsApp message text for smishing and fraud indicators."""
    combined = f"{sender_id}\n{message}".lower()
    score = 0
    indicators: list[dict] = []

    def add_indicator(category: str, message_text: str, weight: int, severity: str) -> None:
        nonlocal score
        score += weight
        indicators.append({"category": category, "message": message_text, "severity": severity})

    for pattern, label, pts in URGENCY_PATTERNS:
        if re.search(pattern, combined, re.IGNORECASE):
            add_indicator("Urgency", label, pts, "high" if pts >= 20 else "medium")

    for pattern, label, pts in CREDENTIAL_OR_PAYMENT_PATTERNS:
        if re.search(pattern, combined, re.IGNORECASE):
            add_indicator("Payment / Credential Request", label, pts, "high" if pts >= 22 else "medium")

    for pattern, label, pts in PRIZE_OR_JOB_PATTERNS:
        if re.search(pattern, combined, re.IGNORECASE):
            add_indicator("Fake Prize / Lure", label, pts, "high" if pts >= 22 else "medium")

    brands = [b for b in BRAND_IMPERSONATION_TERMS if b in combined]
    if brands:
        add_indicator(
            "Impersonation Signal",
            f"References well-known brand/authority ({', '.join(b.upper() for b in brands[:3])}); verify sender officially.",
            10,
            "medium",
        )

    if re.search(r"\b(upi\.|paytm|gpay|phonepe|@ybl|@okaxis|@okicici|@ibl|@paytm)\b", combined):
        add_indicator(
            "Payment Handle Mention",
            "Contains a UPI handle or payment app reference. Never enter your UPI PIN to receive money.",
            14,
            "medium",
        )

    urls = URL_EXTRACT_RE.findall(message)
    url_pts, url_findings, url_reasons = _inspect_embedded_urls(urls)
    if url_pts > 0:
        for r in url_reasons:
            add_indicator("Suspicious URL", r, 0, "high")
        score += url_pts

    final_score = min(score, 100)
    risk_level = _classify_risk(final_score)

    if not indicators:
        indicators.append(
            {
                "category": "Pattern Check",
                "message": "No common SMS scam keywords were detected by local rules.",
                "severity": "low",
            }
        )

    recommendations = (
        [
            "Do NOT tap links, call back unknown numbers, or reply with personal details.",
            "Never share OTPs or enter a UPI PIN to receive refunds, prizes, or cashback.",
            "Block and report the sender (in India, forward spam/fraud details to Chakshu at sancharsaathi.gov.in or call 1930 for financial loss).",
        ]
        if risk_level in {"high", "medium"}
        else [
            "Stay cautious with unsolicited messages referencing money, accounts, or rewards.",
            "Confirm sender identity independently using official apps or websites.",
        ]
    )

    return {
        "risk_score": final_score,
        "risk_level": risk_level,
        "indicators": indicators,
        "extracted_urls": url_findings,
        "recommendations": recommendations,
        "report_summary": (
            f"CyberShield SMS Analysis Report\n"
            f"Risk Level: {risk_level.upper()} ({final_score}/100)\n"
            f"Sender ID: {sender_id or 'Not provided'}\n"
            f"Indicators Found: {len(indicators)}\n"
            + "\n".join(f"- [{i['category']}] {i['message']}" for i in indicators)
            + "\nNote: Automated analysis cannot guarantee safety."
        ),
        "disclaimer": (
            "Automated SMS pattern analysis cannot guarantee a message is legitimate. "
            "Never share OTPs, PINs, or payment details."
        ),
    }


def inspect_qr_destination(decoded_text: str) -> dict:
    """Safely inspect a decoded QR code payload without navigating to it."""
    raw = decoded_text.strip()
    lower = raw.lower()
    warnings: list[str] = []
    score = 0
    payload_type = "text"
    threat_intel_status = "not_applicable"
    threat_labels: list[str] = []

    if lower.startswith("upi://"):
        payload_type = "upi_payment"
        score = 35
        warnings.append(
            "This QR code initiates a UPI payment request. Scanning & entering your PIN ALWAYS debits money — never credits a refund."
        )
        if "am=" in lower:
            warnings.append("Contains a pre-filled payment amount parameter.")
            score += 15
    elif lower.startswith(("javascript:", "data:", "file:", "ftp:", "tel:", "smsto:", "sms:")):
        payload_type = "unsafe_scheme"
        score = 80
        warnings.append(f"Potentially unsafe or action-triggering URI scheme detected: '{lower.split(':', 1)[0]}:'.")
    elif lower.startswith(("http://", "https://")):
        payload_type = "url"
        ssrf_warnings = inspect_ssrf_risk(raw)
        if ssrf_warnings:
            score = 85
            warnings.extend(ssrf_warnings)
        else:
            try:
                normalized = validate_and_normalize_url(raw)
                h = analyze_url_heuristics(normalized)
                score = h.risk_score
                warnings.extend(h.reasons)
                host = (urlparse(normalized).hostname or "").lower()
                if any(host == s or host.endswith(f".{s}") for s in URL_SHORTENERS):
                    score = min(score + 20, 100)
                    warnings.insert(0, "Uses a URL shortener that hides the true destination website.")

                sb = check_url_with_safe_browsing(normalized)
                threat_intel_status = sb.status
                if sb.status == "threat_detected":
                    score = max(score, 95)
                    threat_labels = [format_threat_label(t) for t in sb.threat_types]
                    warnings.insert(
                        0,
                        f"Google Safe Browsing API v5 flagged this destination as dangerous: {', '.join(threat_labels)}.",
                    )
            except ValueError as exc:
                score = 55
                warnings.append(f"Malformed URL encoded in QR: {exc}")
    else:
        payload_type = "text"
        warnings.append("QR payload is plain text (not a web link). Review carefully before acting on it.")

    risk_level = _classify_risk(min(score, 100))
    return {
        "decoded_payload": raw,
        "payload_type": payload_type,
        "risk_score": min(score, 100),
        "risk_level": risk_level,
        "threat_intel_status": threat_intel_status,
        "threat_labels": threat_labels,
        "warnings": warnings,
        "recommendations": [
            "Never open unknown QR destinations automatically.",
            "Verify the merchant or sender name before approving any UPI/payment request.",
            "Avoid scanning QR codes received via WhatsApp/email claiming cashbacks or refunds.",
        ],
    }


def _mask_sensitive(val: str, category: str) -> str:
    if category == "Email Address" and "@" in val:
        u, d = val.split("@", 1)
        return f"{u[:2]}{'*' * max(len(u) - 2, 3)}@{d}"
    if len(val) <= 6:
        return "*" * 6
    return f"{val[:3]}{'*' * min(max(len(val) - 6, 4), 10)}{val[-3:]}"


LEAKAGE_PATTERNS = [
    ("API Key / Secret Token", "critical", 30, re.compile(r"\b(?:sk|pk|api|tok|key|AIza)[A-Za-z0-9_-]{12,}\b")),
    ("JWT Access Token", "critical", 30, re.compile(r"\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\b")),
    ("Card-like Number", "high", 25, re.compile(r"\b(?:\d{4}[-\s]?){3}\d{4}\b")),
    ("Aadhaar-like 12-Digit ID", "high", 24, re.compile(r"\b\d{4}\s\d{4}\s\d{4}\b")),
    ("PAN-like Identifier", "high", 22, re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b")),
    ("Email Address", "medium", 10, re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")),
    ("Phone Number", "medium", 12, re.compile(r"(?:\+?\d{1,3}[-\s]?)?\b\d{10}\b")),
    ("IPv4 Address", "low", 6, re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")),
]


def inspect_leakage_text(raw_text: str) -> dict:
    """Detect sensitive patterns and mask every matched value without storing raw text."""
    findings = []
    raw_score = 0
    for category, severity, weight, pattern in LEAKAGE_PATTERNS:
        matches = list(dict.fromkeys(pattern.findall(raw_text)))
        if matches:
            raw_score += weight + min((len(matches) - 1) * 5, 15)
            findings.append(
                {
                    "category": category,
                    "severity": severity,
                    "count": len(matches),
                    "masked_samples": [_mask_sensitive(m, category) for m in matches[:5]],
                }
            )

    score = min(raw_score, 100)
    return {
        "risk_score": score,
        "risk_level": _classify_risk(score),
        "total_matches": sum(f["count"] for f in findings),
        "findings": findings,
        "mode": "local_pattern_detection",
        "privacy_notice": (
            "Your submitted text is inspected in memory only and is NEVER stored in the database "
            "or transmitted to third-party breach services. Local pattern checks differ from verified "
            "external breach databases."
        ),
    }
