"""Alembic migration environment configured for SQLite and FastAPI settings."""

from logging.config import fileConfig
from typing import Any

from alembic import context

import app.models  # noqa: F401 - register all business ORM models
import app.seeds.history  # noqa: F401 - register technical seed_history table
from app.core.config import get_settings
from app.db.base import Base, UTCDateTime
from app.db.session import create_db_engine

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata


def _get_database_url() -> str:
    """Return explicit sqlalchemy.url override or fall back to backend Settings."""
    configured = (config.get_main_option("sqlalchemy.url") or "").strip()
    if configured:
        return configured
    return get_settings().DATABASE_URL


def _render_item(type_: str, obj: Any, autogen_context: Any) -> str | bool:
    """Render UTCDateTime as standard SQLAlchemy DateTime(timezone=True) in migrations."""
    if type_ == "type" and isinstance(obj, UTCDateTime):
        return "sa.DateTime(timezone=True)"
    return False


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = _get_database_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        render_as_batch=True,
        render_item=_render_item,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode using the configured SQLite engine."""
    connectable = create_db_engine(_get_database_url())

    try:
        with connectable.connect() as connection:
            context.configure(
                connection=connection,
                target_metadata=target_metadata,
                render_as_batch=True,
                render_item=_render_item,
                compare_type=True,
            )

            with context.begin_transaction():
                context.run_migrations()
    finally:
        connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
