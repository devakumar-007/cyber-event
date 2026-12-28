from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    func,
)
from sqlalchemy.dialects.mysql import INTEGER, SMALLINT
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class QuizAttempt(Base):
    """ORM model mapped to the existing `quiz_attempts` table."""

    __tablename__ = "quiz_attempts"
    __table_args__ = (
        CheckConstraint("total_questions > 0", name="chk_quiz_attempts_total_positive"),
        CheckConstraint(
            "correct_answers <= total_questions",
            name="chk_quiz_attempts_correct_range",
        ),
        CheckConstraint("score BETWEEN 0.00 AND 100.00", name="chk_quiz_attempts_score_range"),
        Index("idx_quiz_attempts_user_id", "user_id"),
        Index("idx_quiz_attempts_score", "score"),
        Index("idx_quiz_attempts_completed_at", "completed_at"),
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
    total_questions: Mapped[int] = mapped_column(
        SMALLINT(unsigned=True), nullable=False
    )
    correct_answers: Mapped[int] = mapped_column(
        SMALLINT(unsigned=True), nullable=False
    )
    score: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    user: Mapped["User"] = relationship("User", back_populates="quiz_attempts")
