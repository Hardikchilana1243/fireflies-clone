"""TranscriptSegment ORM model.

Note on cross-table validation:
- Same-meeting speaker integrity is enforced at the database level via the
  composite foreign key ``(meeting_id, participant_id) -> participants(meeting_id, id)``.
- Cross-table invariants such as verifying ``end_ms`` does not exceed
  ``meetings.duration_seconds * 1000`` will be enforced in the service layer.
"""

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, ForeignKeyConstraint, Index, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting
    from app.models.participant import Participant


class TranscriptSegment(TimestampMixin, Base):
    """Speaker-attributed utterance persisted with integer millisecond timestamps."""

    __tablename__ = "transcript_segments"
    __table_args__ = (
        ForeignKeyConstraint(
            ["meeting_id", "participant_id"],
            ["participants.meeting_id", "participants.id"],
            ondelete="NO ACTION",
            name="fk_transcript_segments_meeting_participant",
        ),
        CheckConstraint("start_ms >= 0", name="ck_transcript_segments_start_ms_non_negative"),
        CheckConstraint("end_ms > start_ms", name="ck_transcript_segments_end_after_start"),
        CheckConstraint(
            "length(trim(text, ' ' || char(9) || char(10) || char(13))) > 0",
            name="ck_transcript_segments_text_non_blank",
        ),
        Index("ix_transcript_segments_meeting_start_ms", "meeting_id", "start_ms"),
        Index("ix_transcript_segments_participant_id", "participant_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE", name="fk_transcript_segments_meeting_id"),
        nullable=False,
    )
    participant_id: Mapped[int] = mapped_column(Integer, nullable=False)
    start_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    end_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)

    meeting: Mapped["Meeting"] = relationship(
        back_populates="transcript_segments",
        foreign_keys=[meeting_id],
    )
    participant: Mapped["Participant"] = relationship(
        back_populates="transcript_segments",
        primaryjoin=(
            "and_(TranscriptSegment.meeting_id == remote(Participant.meeting_id), "
            "foreign(TranscriptSegment.participant_id) == remote(Participant.id))"
        ),
        overlaps="meeting,transcript_segments",
    )
