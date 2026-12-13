"""Integration tests for Phase 20 topic directory, topic filtering, and global transcript search."""

from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import KeyTopic, Meeting, Participant, TranscriptSegment

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def search_topics_client(tmp_path: Path) -> Generator[TestClient, None, None]:
    db_path = tmp_path / "search_topics_test.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
    app = create_app(
        settings=Settings(
            _env_file=None,
            DATABASE_URL=f"sqlite:///{db_path}",
            CORS_ORIGINS=["http://localhost:3000"],
            LOG_LEVEL="INFO",
        )
    )

    def _override_get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db

    with session_factory() as db:
        m1 = Meeting(
            title="Release Readiness Sync",
            meeting_date=datetime(2026, 3, 10, 14, 0, tzinfo=timezone.utc),
            duration_seconds=900,
            source="seeded",
        )
        m2 = Meeting(
            title="Customer Feedback Review",
            meeting_date=datetime(2026, 3, 12, 16, 0, tzinfo=timezone.utc),
            duration_seconds=600,
            source="uploaded",
        )
        m3 = Meeting(
            title="Latency Optimization Workshop",
            meeting_date=datetime(2026, 3, 14, 18, 0, tzinfo=timezone.utc),
            duration_seconds=1200,
            source="manual",
        )
        db.add_all([m1, m2, m3])
        db.flush()

        p1 = Participant(meeting_id=m1.id, name="Maya Chen")
        p2 = Participant(meeting_id=m2.id, name="Liam Patel")
        p3 = Participant(meeting_id=m3.id, name="Maya Chen")
        db.add_all([p1, p2, p3])
        db.flush()

        db.add_all(
            [
                KeyTopic(meeting_id=m1.id, name="Observability", position=0),
                KeyTopic(meeting_id=m1.id, name="SQLite Locks", position=1),
                KeyTopic(meeting_id=m2.id, name="observability", position=0),
                KeyTopic(meeting_id=m3.id, name="Caching 100%", position=0),
            ]
        )

        db.add_all(
            [
                TranscriptSegment(
                    meeting_id=m1.id,
                    participant_id=p1.id,
                    start_ms=5_000,
                    end_ms=12_000,
                    text="We observed canary rollback latency spike during database failover.",
                ),
                TranscriptSegment(
                    meeting_id=m1.id,
                    participant_id=p1.id,
                    start_ms=25_000,
                    end_ms=34_000,
                    text="Second mention of canary telemetry metrics looks healthy.",
                ),
                TranscriptSegment(
                    meeting_id=m2.id,
                    participant_id=p2.id,
                    start_ms=10_000,
                    end_ms=19_000,
                    text="Customer latency hit 100% target and canary build is stable.",
                ),
                TranscriptSegment(
                    meeting_id=m3.id,
                    participant_id=p3.id,
                    start_ms=2_000,
                    end_ms=9_000,
                    text="Underscore token_name_test handled properly without wildcard leak.",
                ),
            ]
        )
        db.commit()

    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_topics_directory_and_meeting_topic_filter(
    search_topics_client: TestClient,
) -> None:
    dir_resp = search_topics_client.get("/api/v1/meetings/topics")
    assert dir_resp.status_code == 200
    dir_data = dir_resp.json()
    assert dir_data["total"] == 3
    topics_by_lower = {item["topic"].lower(): item["meeting_count"] for item in dir_data["items"]}
    assert topics_by_lower == {
        "observability": 2,
        "caching 100%": 1,
        "sqlite locks": 1,
    }

    # Wildcard `%` search matches literally only "Caching 100%"
    wildcard_resp = search_topics_client.get("/api/v1/meetings/topics", params={"search": "100%"})
    assert wildcard_resp.status_code == 200
    assert [item["topic"] for item in wildcard_resp.json()["items"]] == ["Caching 100%"]

    # Topic filter combines cleanly with participant & pagination
    list_resp = search_topics_client.get(
        "/api/v1/meetings",
        params={"topic": "Observability", "participant": "Liam", "page": 1, "page_size": 10},
    )
    assert list_resp.status_code == 200
    list_data = list_resp.json()
    assert list_data["total"] == 1
    assert [item["title"] for item in list_data["items"]] == ["Customer Feedback Review"]


def test_global_search_matches_titles_and_transcript_content_without_duplicates(
    search_topics_client: TestClient,
) -> None:
    # Transcript-only keyword ("canary") across 2 meetings without duplicating m1 (2 hitting turns)
    resp = search_topics_client.get("/api/v1/meetings/search", params={"q": "canary"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["query"] == "canary"
    assert data["total"] == 2
    titles = [item["title"] for item in data["items"]]
    assert titles == ["Customer Feedback Review", "Release Readiness Sync"]

    m1_result = data["items"][1]
    assert m1_result["title_match"] is False
    assert m1_result["transcript_match_count"] == 2
    assert len(m1_result["snippets"]) == 2
    assert m1_result["snippets"][0]["speaker_name"] == "Maya Chen"
    assert m1_result["snippets"][0]["start_ms"] == 5_000

    # Query matching BOTH title ("Latency") and transcript segments ("latency") stays deduplicated
    combined_resp = search_topics_client.get("/api/v1/meetings/search", params={"q": "latency"})
    assert combined_resp.status_code == 200
    combined_data = combined_resp.json()
    assert combined_data["total"] == 3
    ids = [item["id"] for item in combined_data["items"]]
    assert len(ids) == len(set(ids))
    assert combined_data["items"][0]["title_match"] is True

    # Literal SQL wildcard safety (`_`) matches only exact underscore text, not every character
    underscore_resp = search_topics_client.get("/api/v1/meetings/search", params={"q": "token_name"})
    assert underscore_resp.status_code == 200
    assert underscore_resp.json()["total"] == 1
    assert underscore_resp.json()["items"][0]["title"] == "Latency Optimization Workshop"

    # Blank query rejected cleanly
    blank_resp = search_topics_client.get("/api/v1/meetings/search", params={"q": "   "})
    assert blank_resp.status_code == 422
