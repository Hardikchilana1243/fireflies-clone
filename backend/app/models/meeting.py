"""Meeting ORM model."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UTCDateTime

if TYPE_CHECKING:
    from app.models.action_item import ActionItem
    from app.models.key_topic import KeyTopic
    from app.models.meeting_chapter import MeetingChapter
    from app.models.meeting_summary import MeetingSummary
    from app.models.participant import Participant
    from app.models.transcript_segment import TranscriptSegment


class Meeting(TimestampMixin, Base):
    """Core meeting record owning participants, transcript, summary, chapters, topics, and tasks."""

    __tablename__ = "meetings"
    __table_args__ = (
        CheckConstraint(
            "length(trim(title, ' ' || char(9) || char(10) || char(13))) > 0",
            name="ck_meetings_title_non_blank",
        ),
        CheckConstraint("duration_seconds >= 0", name="ck_meetings_duration_non_negative"),
        CheckConstraint(
            "source IN ('seeded', 'manual', 'uploaded')",
            name="ck_meetings_source_valid",
        ),
        CheckConstraint(
            "media_type IS NULL OR media_type IN ('audio', 'video')",
            name="ck_meetings_media_type_valid",
        ),
        Index("ix_meetings_meeting_date", "meeting_date"),
        Index("ix_meetings_title", "title"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    meeting_date: Mapped[datetime] = mapped_column(UTCDateTime(), nullable=False)
    duration_seconds: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    media_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    media_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    source: Mapped[str] = mapped_column(
        String(32), nullable=False, default="manual", server_default="manual"
    )

    participants: Mapped[list["Participant"]] = relationship(
        back_populates="meeting",
        cascade="save-update, merge",
        passive_deletes="all",
        order_by="Participant.id",
    )
    transcript_segments: Mapped[list["TranscriptSegment"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="[TranscriptSegment.start_ms, TranscriptSegment.id]",
    )
    summary: Mapped["MeetingSummary | None"] = relationship(
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    action_items: Mapped[list["ActionItem"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ActionItem.id",
    )
    chapters: Mapped[list["MeetingChapter"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="[MeetingChapter.start_ms, MeetingChapter.id]",
    )
    key_topics: Mapped[list["KeyTopic"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="[KeyTopic.position, KeyTopic.id]",
    )
