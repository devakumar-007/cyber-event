import logging
import os
from pathlib import Path
import secrets
from urllib.parse import quote_plus

from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

logger = logging.getLogger(__name__)


class Settings:
    """Application, database, and JWT settings loaded from environment variables."""

    APP_NAME: str = os.getenv(
        "APP_NAME",
        "Cybercrime Awareness and Online Scam Prevention Platform",
    )
    APP_ENV: str = os.getenv("APP_ENV", "development")
    APP_VERSION: str = os.getenv("APP_VERSION", "1.0.0")

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]

    # MySQL configuration (loaded from environment — never hardcoded secrets)
    DB_HOST: str = os.getenv("DB_HOST", "localhost")
    DB_PORT: int = int(os.getenv("DB_PORT", "3306"))
    DB_NAME: str = os.getenv("DB_NAME", "cybercrime_db")
    DB_USER: str = os.getenv("DB_USER", "")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")

    # JWT configuration (loaded from environment — ephemeral fallback only if unset)
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(48)
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60")
    )

    # Google Safe Browsing API v5 (never exposed to frontend)
    GOOGLE_SAFE_BROWSING_API_KEY: str = os.getenv(
        "GOOGLE_SAFE_BROWSING_API_KEY", ""
    ).strip()
    SAFE_BROWSING_TIMEOUT_SECONDS: float = float(
        os.getenv("SAFE_BROWSING_TIMEOUT_SECONDS", "8")
    )

    # Optional AI Provider for Cyber Safety Assistant (never exposed to frontend)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
    AI_TIMEOUT_SECONDS: float = float(os.getenv("AI_TIMEOUT_SECONDS", "12"))

    # Secure evidence upload folder (outside public web root)
    UPLOAD_DIR: Path = Path(__file__).resolve().parents[2] / "uploads" / "evidence"
    MAX_EVIDENCE_BYTES: int = 5 * 1024 * 1024  # 5 MB

    @property
    def database_url(self) -> str:
        """Build a properly URL-encoded SQLAlchemy PyMySQL connection URL."""
        encoded_user = quote_plus(self.DB_USER)
        encoded_password = quote_plus(self.DB_PASSWORD)
        return (
            f"mysql+pymysql://{encoded_user}:{encoded_password}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}?charset=utf8mb4"
        )


if not os.getenv("JWT_SECRET_KEY"):
    logger.warning(
        "JWT_SECRET_KEY is not set in environment; using an ephemeral per-process key."
    )

settings = Settings()
