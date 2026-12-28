"""AI Cyber Safety Assistant with optional live LLM provider & rule-based fallback.

Safety guarantees:
- Uses Gemini or OpenAI ONLY when credentials exist in backend/.env.
- Never requests passwords, OTPs, PINs, CVVs, or card numbers.
- Clearly declares whether response came from an AI provider or rule-based fallback.
"""

import logging
import re

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are CyberShield AI, a beginner-friendly cybersecurity safety assistant. "
    "Explain phishing, UPI/payment scams, OTP fraud, fake jobs, account security, privacy, "
    "and official cybercrime reporting (India: call 1930 and cybercrime.gov.in). "
    "Give concise, practical bulleted steps. NEVER ask the user for passwords, OTPs, PINs, "
    "CVVs, or bank account credentials."
)

SENSITIVE_CRED_RE = re.compile(
    r"\b(my password is|my otp is|cvv is|card number is|\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b)\b",
    re.IGNORECASE,
)


def _rule_based_reply(message: str) -> str:
    q = message.lower()

    if any(k in q for k in ("upi", "qr", "gpay", "phonepe", "paytm", "refund", "collect request")):
        return (
            "**UPI & Payment Scam Safety:**\n"
            "- Entering your **UPI PIN always sends money** — it is never required to receive refunds, cashback, or buyer payments.\n"
            "- Decline unexpected UPI collect requests or QR codes from strangers.\n"
            "- If money was already debited, call your bank **immediately** and dial **1930** (India Cybercrime Helpline) or file at **cybercrime.gov.in** within the golden hour."
        )

    if any(k in q for k in ("otp", "kyc", "bank", "blocked", "suspended", "sim")):
        return (
            "**OTP & Fake KYC Protection:**\n"
            "- Banks, telecom providers, and government agencies **never** ask for OTPs, PINs, or CVVs over calls, SMS, or WhatsApp.\n"
            "- Do not click shortened links warning your account/KYC will expire today.\n"
            "- Close the message and open your official banking app or dial the number printed on the back of your card."
        )

    if any(k in q for k in ("job", "work from home", "telegram", "task", "rating", "salary")):
        return (
            "**Fake Job & Task Scam Guidance:**\n"
            "- Legitimate employers never ask you to pay a registration fee, training deposit, or prepaid 'task unlock' amount.\n"
            "- Be cautious of recruiters contacting you solely via WhatsApp or Telegram promising daily earnings for simple tasks.\n"
            "- Verify company domain, LinkedIn presence, and offer letters before sharing ID documents or transferring funds."
        )

    if any(k in q for k in ("phish", "email", "link", "url", "click", "attachment", "sms")):
        return (
            "**How to Spot Phishing Emails, SMS & Links:**\n"
            "- Check the **sender's exact email domain** (not just the display name).\n"
            "- Watch for urgent deadlines, generic greetings, unexpected attachments (`.apk`, `.zip`, `.exe`), or shortened URLs.\n"
            "- Paste suspicious links into the **Link Checker** (powered by Google Safe Browsing API v5) or messages into the **Email / SMS Scam Detector** without opening them."
        )

    if any(k in q for k in ("password", "2fa", "mfa", "hacked", "account", "compromised", "login")):
        return (
            "**Account Security & Recovery Steps:**\n"
            "- Use a unique password (12+ characters) for every important account — a password manager helps.\n"
            "- Enable **Multi-Factor Authentication (MFA)** using an authenticator app instead of SMS where possible.\n"
            "- If you suspect compromise: change your password from a trusted device, sign out all active sessions, and review recovery email/phone settings."
        )

    if any(k in q for k in ("report", "police", "1930", "complaint", "fraud", "scammed", "lost money", "digital arrest")):
        return (
            "**Official Cybercrime Reporting Steps (India):**\n"
            "1. Contact your **bank / payment provider** immediately to freeze the transaction or card.\n"
            "2. Call the National Cyber Crime Helpline: **1930** (24x7).\n"
            "3. File a formal complaint at the official **National Cyber Crime Reporting Portal**: **https://cybercrime.gov.in**.\n"
            "4. Save screenshots, transaction UTR numbers, sender phone numbers, and URLs — use our **Report Scam** page to export a structured PDF summary.\n"
            "5. *Reminder:* Real police never conduct 'digital arrests' or demand bail money over video calls."
        )

    if any(k in q for k in ("privacy", "data", "leak", "breach", "permission")):
        return (
            "**Privacy & Data Protection Tips:**\n"
            "- Review app permissions regularly (disable unnecessary SMS, contacts, location, and microphone access).\n"
            "- Never upload private IDs, API keys, or bank statements to untrusted tools.\n"
            "- Use the **Data Leakage Scanner** locally in your browser to check text or files for accidental exposure."
        )

    return (
        "I can help explain:\n"
        "- **Phishing emails, fake SMS & suspicious URLs**\n"
        "- **UPI/QR payment traps & OTP/KYC scams**\n"
        "- **Fake job offers & 'digital arrest' impersonation**\n"
        "- **Password/MFA security & privacy hygiene**\n"
        "- **Official reporting steps** (e.g., India helpline **1930** & **cybercrime.gov.in**)\n\n"
        "Ask about a specific suspicious situation (without pasting passwords, OTPs, PINs, or card numbers)."
    )


def get_assistant_reply(user_message: str) -> dict:
    """Return reply from configured AI provider or honest rule-based fallback."""
    if SENSITIVE_CRED_RE.search(user_message):
        return {
            "reply": (
                "**Privacy Warning:** It looks like your message may include a password, OTP, CVV, "
                "or card number. **Please do NOT share sensitive credentials here.** Remove them and "
                "describe the situation in general terms so I can help you safely."
            ),
            "provider": "Safety Guardrail",
            "mode": "guardrail",
        }

    # Try Gemini API if configured
    if settings.GEMINI_API_KEY:
        try:
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                "gemini-2.0-flash:generateContent"
            )
            with httpx.Client(timeout=settings.AI_TIMEOUT_SECONDS) as client:
                resp = client.post(
                    url,
                    params={"key": settings.GEMINI_API_KEY},
                    json={
                        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                        "contents": [{"parts": [{"text": user_message}]}],
                        "generationConfig": {"temperature": 0.3, "maxOutputTokens": 450},
                    },
                )
            if resp.status_code == 200:
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if text:
                    return {"reply": text, "provider": "Google Gemini AI", "mode": "ai"}
        except Exception as exc:
            logger.warning("Gemini assistant call failed: %s", exc.__class__.__name__)

    # Try OpenAI API if configured
    if settings.OPENAI_API_KEY:
        try:
            with httpx.Client(timeout=settings.AI_TIMEOUT_SECONDS) as client:
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [
                            {"role": "system", "content": SYSTEM_PROMPT},
                            {"role": "user", "content": user_message},
                        ],
                        "temperature": 0.3,
                        "max_tokens": 450,
                    },
                )
            if resp.status_code == 200:
                text = (
                    resp.json()
                    .get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    .strip()
                )
                if text:
                    return {"reply": text, "provider": "OpenAI", "mode": "ai"}
        except Exception as exc:
            logger.warning("OpenAI assistant call failed: %s", exc.__class__.__name__)

    return {
        "reply": _rule_based_reply(user_message),
        "provider": "Rule-based Cyber Safety Engine (Fallback)",
        "mode": "fallback",
    }
