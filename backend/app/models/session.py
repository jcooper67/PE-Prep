from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class ExamSession(Base):
    __tablename__ = "exam_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    mode: Mapped[str] = mapped_column(String, nullable=False)  # practice | exam
    status: Mapped[str] = mapped_column(String, nullable=False, default="in_progress")
    topic_filter: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # JSON array string
    question_ids: Mapped[str] = mapped_column(Text, nullable=False)  # JSON array of question IDs
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    time_limit: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # seconds
    score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # percentage 0-100

    user: Mapped["User"] = relationship("User", back_populates="sessions")  # noqa: F821
    answers: Mapped[list["Answer"]] = relationship("Answer", back_populates="session")  # noqa: F821
