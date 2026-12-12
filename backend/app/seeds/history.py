"""Technical seed initialization history table.

Tracks applied seed versions as infrastructure metadata (not a business entity)
so repeated runs of ``python -m app.seeds`` remain idempotent without resetting
user edits or restoring deleted meetings.
"""

from datetime import datetime

from sqlalchemy import Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, UTCDateTime, utc_now


class SeedHistory(Base):
    """Records applied seed dataset versions."""

    __tablename__ = "seed_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    seed_key: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    version: Mapped[str] = mapped_column(String(32), nullable=False)
    applied_at: Mapped[datetime] = mapped_column(
        UTCDateTime(),
        default=utc_now,
        server_default=func.current_timestamp(),
        nullable=False,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
