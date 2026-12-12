"""MeetingChapter ORM model."""

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting


class MeetingChapter(TimestampMixin, Base):
    """Chronological section marker with millisecond start/end bounds for player seeking."""

    __tablename__ = "meeting_chapters"
    __table_args__ = (
        CheckConstraint(
            "length(trim(title, ' ' || char(9) || char(10) || char(13))) > 0",
            name="ck_meeting_chapters_title_non_blank",
        ),
        CheckConstraint("start_ms >= 0", name="ck_meeting_chapters_start_ms_non_negative"),
        CheckConstraint(
            "end_ms IS NULL OR end_ms > start_ms",
            name="ck_meeting_chapters_end_after_start",
        ),
        Index("ix_meeting_chapters_meeting_start_ms", "meeting_id", "start_ms"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE", name="fk_meeting_chapters_meeting_id"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    end_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    meeting: Mapped["Meeting"] = relationship(back_populates="chapters")
