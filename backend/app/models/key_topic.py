"""KeyTopic ORM model."""

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting


class KeyTopic(TimestampMixin, Base):
    """Ordered discussion topic associated with a meeting."""

    __tablename__ = "key_topics"
    __table_args__ = (
        UniqueConstraint("meeting_id", "name", name="uq_key_topics_meeting_name"),
        CheckConstraint(
            "length(trim(name, ' ' || char(9) || char(10) || char(13))) > 0",
            name="ck_key_topics_name_non_blank",
        ),
        CheckConstraint("position >= 0", name="ck_key_topics_position_non_negative"),
        Index("ix_key_topics_meeting_position", "meeting_id", "position"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE", name="fk_key_topics_meeting_id"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")

    meeting: Mapped["Meeting"] = relationship(back_populates="key_topics")
