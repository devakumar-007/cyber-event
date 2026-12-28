from datetime import datetime

from sqlalchemy import DateTime, Index, String, UniqueConstraint, func
from sqlalchemy.dialects.mysql import INTEGER, LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class AwarenessContent(Base):
    """ORM model mapped to the existing `awareness_content` table."""

    __tablename__ = "awareness_content"
    __table_args__ = (
        UniqueConstraint(
            "title", "category", name="uq_awareness_content_title_category"
        ),
        Index("idx_awareness_content_category", "category"),
        Index("idx_awareness_content_created_at", "created_at"),
        {"mysql_engine": "InnoDB", "mysql_charset": "utf8mb4"},
    )

    id: Mapped[int] = mapped_column(
        INTEGER(unsigned=True), primary_key=True, autoincrement=True
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    content: Mapped[str] = mapped_column(LONGTEXT, nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
    )
