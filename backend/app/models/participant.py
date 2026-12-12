"""Participant ORM model."""

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.action_item import ActionItem
    from app.models.meeting import Meeting
    from app.models.transcript_segment import TranscriptSegment


class Participant(TimestampMixin, Base):
    """Meeting-specific attendee/speaker referenced by transcript segments and action items."""

    __tablename__ = "participants"
    __table_args__ = (
        UniqueConstraint("meeting_id", "id", name="uq_participants_meeting_id_id"),
        CheckConstraint(
            "length(trim(name, ' ' || char(9) || char(10) || char(13))) > 0",
            name="ck_participants_name_non_blank",
        ),
        Index("ix_participants_meeting_id", "meeting_id"),
        Index("ix_participants_name", "name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE", name="fk_participants_meeting_id"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    role: Mapped[str | None] = mapped_column(String(100), nullable=True)
    avatar_color: Mapped[str | None] = mapped_column(String(32), nullable=True)

    meeting: Mapped["Meeting"] = relationship(back_populates="participants")
    transcript_segments: Mapped[list["TranscriptSegment"]] = relationship(
        back_populates="participant",
        primaryjoin=(
            "and_(Participant.meeting_id == TranscriptSegment.meeting_id, "
            "Participant.id == foreign(TranscriptSegment.participant_id))"
        ),
        overlaps="meeting,transcript_segments",
        passive_deletes=True,
        order_by="[TranscriptSegment.start_ms, TranscriptSegment.id]",
    )
    action_items: Mapped[list["ActionItem"]] = relationship(
        back_populates="assignee",
        primaryjoin=(
            "and_(Participant.meeting_id == ActionItem.meeting_id, "
            "Participant.id == foreign(ActionItem.assignee_id))"
        ),
        overlaps="action_items,meeting",
        passive_deletes=True,
        order_by="ActionItem.id",
    )
