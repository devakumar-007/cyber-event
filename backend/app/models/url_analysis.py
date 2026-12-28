from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.mysql import INTEGER, TINYINT
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class UrlAnalysis(Base):
    """ORM model mapped to the existing `url_analysis` table."""

    __tablename__ = "url_analysis"
    __table_args__ = (
        CheckConstraint("risk_score BETWEEN 0 AND 100", name="chk_url_analysis_risk_score"),
        Index("idx_url_analysis_user_id", "user_id"),
        Index("idx_url_analysis_risk_level", "risk_level"),
        Index("idx_url_analysis_analyzed_at", "analyzed_at"),
        Index(
            "idx_url_analysis_submitted_url",
            "submitted_url",
            mysql_length=255,
        ),
        {"mysql_engine": "InnoDB", "mysql_charset": "utf8mb4"},
    )

    id: Mapped[int] = mapped_column(
        INTEGER(unsigned=True), primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        INTEGER(unsigned=True),
        ForeignKey("users.id", ondelete="CASCADE", onupdate="CASCADE"),
        nullable=False,
    )
    submitted_url: Mapped[str] = mapped_column(String(2048), nullable=False)
    risk_level: Mapped[str] = mapped_column(
        Enum("safe", "suspicious", "unknown", name="url_risk_level_enum"),
        nullable=False,
        server_default="unknown",
    )
    risk_score: Mapped[int] = mapped_column(
        TINYINT(unsigned=True), nullable=False, server_default="0"
    )
    analysis_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    analyzed_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    user: Mapped["User"] = relationship("User", back_populates="url_analyses")
