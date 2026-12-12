"""MeetingSummary ORM model."""

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting


class MeetingSummary(TimestampMixin, Base):
    """One-to-one summary and editable notes attached to a meeting."""

    __tablename__ = "meeting_summaries"
    __table_args__ = (
        UniqueConstraint("meeting_id", name="uq_meeting_summaries_meeting_id"),
        CheckConstraint(
            "source IN ('seeded', 'mocked', 'heuristic', 'manual')",
            name="ck_meeting_summaries_source_valid",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE", name="fk_meeting_summaries_meeting_id"),
        nullable=False,
    )
    overview: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    source: Mapped[str] = mapped_column(
        String(32), nullable=False, default="manual", server_default="manual"
    )

    meeting: Mapped["Meeting"] = relationship(back_populates="summary")
