"""ActionItem ORM model."""

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UTCDateTime

if TYPE_CHECKING:
    from app.models.meeting import Meeting
    from app.models.participant import Participant


class ActionItem(TimestampMixin, Base):
    """Follow-up task owned by a meeting and optionally assigned to a same-meeting participant."""

    __tablename__ = "action_items"
    __table_args__ = (
        ForeignKeyConstraint(
            ["meeting_id", "assignee_id"],
            ["participants.meeting_id", "participants.id"],
            ondelete="NO ACTION",
            name="fk_action_items_meeting_assignee",
        ),
        CheckConstraint(
            "length(trim(description, ' ' || char(9) || char(10) || char(13))) > 0",
            name="ck_action_items_description_non_blank",
        ),
        CheckConstraint(
            "(is_completed = 0 AND completed_at IS NULL) "
            "OR (is_completed = 1 AND completed_at IS NOT NULL)",
            name="ck_action_items_completion_consistency",
        ),
        Index("ix_action_items_meeting_completed", "meeting_id", "is_completed"),
        Index("ix_action_items_assignee_id", "assignee_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE", name="fk_action_items_meeting_id"),
        nullable=False,
    )
    assignee_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    is_completed: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("0")
    )
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)

    meeting: Mapped["Meeting"] = relationship(
        back_populates="action_items",
        foreign_keys=[meeting_id],
    )
    assignee: Mapped["Participant | None"] = relationship(
        back_populates="action_items",
        primaryjoin=(
            "and_(ActionItem.meeting_id == remote(Participant.meeting_id), "
            "foreign(ActionItem.assignee_id) == remote(Participant.id))"
        ),
        overlaps="action_items,meeting",
    )
