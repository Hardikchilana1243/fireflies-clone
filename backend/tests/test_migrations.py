"""Tests for Alembic schema migrations on isolated temporary SQLite databases."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import inspect, text

import app.models  # noqa: F401
import app.seeds.history  # noqa: F401
from app.db.base import Base
from app.db.session import create_db_engine

BACKEND_DIR = Path(__file__).resolve().parents[1]
EXPECTED_BUSINESS_TABLES = {
    "meetings",
    "participants",
    "transcript_segments",
    "meeting_summaries",
    "action_items",
    "meeting_chapters",
    "key_topics",
}


def _make_alembic_config(db_path: Path) -> Config:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    return cfg


def test_alembic_upgrade_downgrade_and_schema_parity(tmp_path: Path) -> None:
    db_path = tmp_path / "alembic_test.db"
    cfg = _make_alembic_config(db_path)
    script = ScriptDirectory.from_config(cfg)
    expected_head = script.get_current_head()
    assert expected_head is not None

    # 1. Upgrade empty database to head
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    try:
        inspector = inspect(engine)
        table_names = set(inspector.get_table_names())
        assert EXPECTED_BUSINESS_TABLES.issubset(table_names)
        assert "seed_history" in table_names
        assert "alembic_version" in table_names

        # 2. Verify revision matches script head
        with engine.connect() as conn:
            rev = MigrationContext.configure(conn).get_current_revision()
            assert rev == expected_head
            assert conn.execute(text("PRAGMA foreign_keys")).scalar_one() == 1
            assert conn.execute(text("PRAGMA foreign_key_check")).fetchall() == []

        # 3. Verify constraints and indexes match ORM metadata
        for table_name in EXPECTED_BUSINESS_TABLES:
            orm_table = Base.metadata.tables[table_name]
            orm_indexes = {idx.name for idx in orm_table.indexes}
            migrated_indexes = {idx["name"] for idx in inspector.get_indexes(table_name)}
            assert orm_indexes.issubset(migrated_indexes)

            orm_fks = {fk.name for fk in orm_table.foreign_key_constraints if fk.name}
            migrated_fks = {fk["name"] for fk in inspector.get_foreign_keys(table_name) if fk.get("name")}
            assert orm_fks == migrated_fks

            orm_checks = {
                c.name for c in orm_table.constraints if c.__class__.__name__ == "CheckConstraint" and c.name
            }
            migrated_checks = {c["name"] for c in inspector.get_check_constraints(table_name) if c.get("name")}
            assert orm_checks == migrated_checks

        # 4. Verify Alembic detects zero pending model-to-migration differences
        command.check(cfg)
    finally:
        engine.dispose()

    # 5. Downgrade cleanly to base
    command.downgrade(cfg, "base")
    engine_after_down = create_db_engine(f"sqlite:///{db_path}")
    try:
        remaining_tables = set(inspect(engine_after_down).get_table_names())
        assert EXPECTED_BUSINESS_TABLES.isdisjoint(remaining_tables)
        assert "seed_history" not in remaining_tables
    finally:
        engine_after_down.dispose()

    # 6. Upgrade again after downgrade
    command.upgrade(cfg, "head")
    engine_reup = create_db_engine(f"sqlite:///{db_path}")
    try:
        with engine_reup.connect() as conn:
            assert MigrationContext.configure(conn).get_current_revision() == expected_head
    finally:
        engine_reup.dispose()
