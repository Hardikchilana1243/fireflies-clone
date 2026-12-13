"""Integration tests for Meetings CRUD, search, filtering, sorting, pagination, and integrity."""

from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import ActionItem, Meeting, Participant
from app.seeds.seed import run_seed

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def seeded_api_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Engine, Path], None, None]:
    """Create a migrated, seeded temporary SQLite database and wired TestClient."""
    db_path = tmp_path / "meetings_api_test.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
    with session_factory() as session:
        report = run_seed(session)
        assert report.applied is True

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
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as client:
            yield client, session_factory, engine, db_path
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_list_all_seeded_meetings_and_pagination_metadata(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    resp = client.get("/api/v1/meetings")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 8
    assert body["page"] == 1
    assert body["page_size"] == 20
    assert body["total_pages"] == 1
    assert len(body["items"]) == 8

    # Library items include participants, omit transcript_segments
    first = body["items"][0]
    assert "participants" in first and len(first["participants"]) >= 3
    assert "transcript_segments" not in first

    # Default newest-first sorting
    dates = [datetime.fromisoformat(item["meeting_date"]) for item in body["items"]]
    assert dates == sorted(dates, reverse=True)

    # Multi-page slicing
    page2 = client.get("/api/v1/meetings", params={"page": 2, "page_size": 3})
    assert page2.status_code == 200
    p2_body = page2.json()
    assert p2_body["total"] == 8
    assert p2_body["page"] == 2
    assert p2_body["page_size"] == 3
    assert p2_body["total_pages"] == 3
    assert len(p2_body["items"]) == 3


def test_oldest_sorting_and_tie_breaker(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    resp = client.get("/api/v1/meetings", params={"sort": "oldest"})
    assert resp.status_code == 200
    items = resp.json()["items"]
    dates = [datetime.fromisoformat(item["meeting_date"]) for item in items]
    assert dates == sorted(dates)
    assert items[0]["title"] == "Quarterly Business Review"
    assert items[-1]["title"] == "Engineering Weekly Standup"


def test_title_search_case_insensitive_partial_and_literal_wildcards(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    r1 = client.get("/api/v1/meetings", params={"search": "engineering"})
    assert r1.status_code == 200
    assert [i["title"] for i in r1.json()["items"]] == ["Engineering Weekly Standup"]

    r2 = client.get("/api/v1/meetings", params={"search": "REVIEW"})
    assert r2.status_code == 200
    assert {i["title"] for i in r2.json()["items"]} == {
        "Marketing Strategy Review",
        "UI/UX Design Review",
        "Quarterly Business Review",
    }

    # SQL LIKE wildcard '%' must be escaped and treated literally (no matches)
    r_pct = client.get("/api/v1/meetings", params={"search": "%"})
    assert r_pct.status_code == 200
    assert r_pct.json()["total"] == 0
    assert r_pct.json()["items"] == []
    assert r_pct.json()["total_pages"] == 0


def test_participant_filter_no_duplicates_and_combined_date_range(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    # Common substring matching multiple participants in same meeting must not duplicate rows
    r_multi = client.get("/api/v1/meetings", params={"participant": "e"})
    assert r_multi.status_code == 200
    ids = [i["id"] for i in r_multi.json()["items"]]
    assert len(ids) == len(set(ids))

    # Specific participant filter
    r_michael = client.get("/api/v1/meetings", params={"participant": "michael rivera"})
    assert r_michael.status_code == 200
    assert {i["title"] for i in r_michael.json()["items"]} == {
        "Product Roadmap — Q1 Planning",
        "Marketing Strategy Review",
        "Quarterly Business Review",
    }

    # Inclusive date_to: Engineering Weekly Standup is 2026-12-11T16:30:00Z
    r_date = client.get(
        "/api/v1/meetings",
        params={"date_from": "2026-12-09", "date_to": "2026-12-11"},
    )
    assert r_date.status_code == 200
    assert {i["title"] for i in r_date.json()["items"]} == {
        "Engineering Weekly Standup",
        "Product Roadmap — Q1 Planning",
        "Client Discovery Call",
    }

    # Combined title search + participant + date range
    r_combo = client.get(
        "/api/v1/meetings",
        params={
            "search": "Roadmap",
            "participant": "Michael",
            "date_from": "2026-12-10",
            "date_to": "2026-12-10",
        },
    )
    assert r_combo.status_code == 200
    assert [i["title"] for i in r_combo.json()["items"]] == [
        "Product Roadmap — Q1 Planning"
    ]


@pytest.mark.parametrize(
    "params",
    [
        {"page": 0},
        {"page_size": 0},
        {"page_size": 101},
        {"sort": "title"},
        {"date_from": "2026-12-12", "date_to": "2026-12-01"},
    ],
)
def test_list_meetings_rejects_invalid_query_parameters(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
    params: dict[str, object],
) -> None:
    client, _, _, _ = seeded_api_env
    resp = client.get("/api/v1/meetings", params=params)
    assert resp.status_code == 422


def test_meeting_detail_ordered_nested_content_and_404(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    list_resp = client.get("/api/v1/meetings", params={"search": "Engineering"})
    meeting_id = list_resp.json()["items"][0]["id"]

    detail_resp = client.get(f"/api/v1/meetings/{meeting_id}")
    assert detail_resp.status_code == 200
    detail = detail_resp.json()

    assert detail["title"] == "Engineering Weekly Standup"
    assert detail["source"] == "seeded"
    assert len(detail["participants"]) == 4
    assert len(detail["transcript_segments"]) == 38
    assert detail["summary"] is not None
    assert detail["summary"]["source"] == "seeded"
    assert len(detail["action_items"]) == 5
    assert len(detail["chapters"]) == 4
    assert len(detail["key_topics"]) == 5

    # Verify ordering & speaker embedding
    start_times = [seg["start_ms"] for seg in detail["transcript_segments"]]
    assert start_times == sorted(start_times)
    assert all(isinstance(seg["start_ms"], int) for seg in detail["transcript_segments"])
    assert detail["transcript_segments"][0]["speaker"]["name"] == "Alex Morgan"

    chapter_starts = [ch["start_ms"] for ch in detail["chapters"]]
    assert chapter_starts == sorted(chapter_starts)

    topic_positions = [t["position"] for t in detail["key_topics"]]
    assert topic_positions == [0, 1, 2, 3, 4]

    # Action items include assignee details when assigned and None when unassigned
    assignees = [item["assignee"]["name"] if item["assignee"] else None for item in detail["action_items"]]
    assert "James Wilson" in assignees
    assert None in assignees

    # Nonexistent ID
    missing = client.get("/api/v1/meetings/999999")
    assert missing.status_code == 404


def test_create_meeting_with_participants_and_utc_normalization(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, db_path = seeded_api_env

    payload = {
        "title": "  New Architecture Kickoff  ",
        "description": "  Initial planning session. ",
        "meeting_date": "2026-12-12T10:30:00-05:00",
        "duration_seconds": 900,
        "media_url": "/media/kickoff.mp3",
        "media_type": "audio",
        "participants": [
            {"name": "  Taylor Reed ", "role": "Staff Engineer", "email": "taylor@example.com", "avatar_color": "#0ea5e9"},
            {"name": "Morgan Fox"},
        ],
    }

    resp = client.post("/api/v1/meetings", json=payload)
    assert resp.status_code == 201
    created = resp.json()
    assert created["title"] == "New Architecture Kickoff"
    assert created["description"] == "Initial planning session."
    assert created["source"] == "manual"
    assert created["duration_seconds"] == 900
    assert created["media_url"] == "/media/kickoff.mp3"
    assert created["media_type"] == "audio"
    assert datetime.fromisoformat(created["meeting_date"]) == datetime(
        2026, 12, 12, 15, 30, tzinfo=timezone.utc
    )
    assert [p["name"] for p in created["participants"]] == ["Taylor Reed", "Morgan Fox"]
    assert created["transcript_segments"] == []
    assert created["summary"] is None
    assert created["action_items"] == []

    # Verify persistence on independent engine connection
    fresh_engine = create_db_engine(f"sqlite:///{db_path}")
    fresh_factory = create_session_factory(fresh_engine)
    try:
        with fresh_factory() as session:
            persisted = session.get(Meeting, created["id"])
            assert persisted is not None
            assert persisted.title == "New Architecture Kickoff"
            assert len(persisted.participants) == 2
    finally:
        fresh_engine.dispose()


@pytest.mark.parametrize(
    "bad_payload",
    [
        {"title": "   ", "meeting_date": "2026-12-12T10:00:00Z", "duration_seconds": 60},
        {"title": "Valid", "meeting_date": "2026-12-12T10:00:00Z", "duration_seconds": -5},
        {"title": "Valid", "meeting_date": "2026-12-12T10:00:00Z", "source": "seeded"},
        {"title": "Valid", "meeting_date": "2026-12-12T10:00:00Z", "media_url": "javascript:alert(1)"},
        {
            "title": "Rollback Test Meeting",
            "meeting_date": "2026-12-12T10:00:00Z",
            "participants": [{"name": "Valid"}, {"name": "   "}],
        },
        {
            "title": "Rollback Email Test",
            "meeting_date": "2026-12-12T10:00:00Z",
            "participants": [{"name": "Valid", "email": "not-an-email"}],
        },
    ],
)
def test_create_meeting_rejects_invalid_data_atomically(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
    bad_payload: dict[str, object],
) -> None:
    client, session_factory, _, _ = seeded_api_env

    resp = client.post("/api/v1/meetings", json=bad_payload)
    assert resp.status_code == 422

    # Ensure atomic rollback (total meetings remains 8)
    with session_factory() as session:
        assert len(session.scalars(select(Meeting)).all()) == 8


def test_patch_meeting_metadata_and_participant_semantics(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, session_factory, _, _ = seeded_api_env

    # Pick two different seeded meetings
    meetings = client.get("/api/v1/meetings").json()["items"]
    eng_id = next(m["id"] for m in meetings if m["title"] == "Engineering Weekly Standup")
    other_id = next(m["id"] for m in meetings if m["title"] == "UI/UX Design Review")
    other_participant_id = client.get(f"/api/v1/meetings/{other_id}").json()["participants"][0]["id"]

    before_detail = client.get(f"/api/v1/meetings/{eng_id}").json()
    speaker_participant = before_detail["participants"][0]
    original_duration = before_detail["duration_seconds"]

    # 1. Partial metadata update preserves omitted fields
    r_meta = client.patch(
        f"/api/v1/meetings/{eng_id}",
        json={"title": "Engineering Weekly Standup — Updated"},
    )
    assert r_meta.status_code == 200
    updated_meta = r_meta.json()
    assert updated_meta["title"] == "Engineering Weekly Standup — Updated"
    assert updated_meta["duration_seconds"] == original_duration
    assert len(updated_meta["participants"]) == 4

    # 2. Rename existing participant (preserving ID + transcript attribution) & add a new participant
    updated_participants_payload = [
        {
            "id": p["id"],
            "name": "Alex Morgan (Lead)" if p["id"] == speaker_participant["id"] else p["name"],
            "role": p["role"],
            "email": p["email"],
            "avatar_color": p["avatar_color"],
        }
        for p in before_detail["participants"]
    ]
    updated_participants_payload.append({"name": "New Reviewer", "role": "QA"})

    r_part = client.patch(
        f"/api/v1/meetings/{eng_id}",
        json={"participants": updated_participants_payload},
    )
    assert r_part.status_code == 200
    part_detail = r_part.json()
    assert len(part_detail["participants"]) == 5
    renamed = next(p for p in part_detail["participants"] if p["id"] == speaker_participant["id"])
    assert renamed["name"] == "Alex Morgan (Lead)"
    assert part_detail["transcript_segments"][0]["speaker"]["id"] == speaker_participant["id"]
    assert part_detail["transcript_segments"][0]["speaker"]["name"] == "Alex Morgan (Lead)"

    # 3. Reject cross-meeting participant ID
    r_cross = client.patch(
        f"/api/v1/meetings/{eng_id}",
        json={"participants": [{"id": other_participant_id, "name": "Hijack"}]},
    )
    assert r_cross.status_code == 409

    # 4. Reject removing a participant referenced by transcript segments (409)
    without_speaker = [
        {"id": p["id"], "name": p["name"]}
        for p in part_detail["participants"]
        if p["id"] != speaker_participant["id"]
    ]
    r_rm_speaker = client.patch(
        f"/api/v1/meetings/{eng_id}",
        json={"participants": without_speaker},
    )
    assert r_rm_speaker.status_code == 409
    assert client.get(f"/api/v1/meetings/{eng_id}").json()["participants"][0]["id"] == speaker_participant["id"]

    # 5. Reject shortening duration below transcript end timestamp (409)
    r_short = client.patch(
        f"/api/v1/meetings/{eng_id}",
        json={"duration_seconds": 10},
    )
    assert r_short.status_code == 409
    assert client.get(f"/api/v1/meetings/{eng_id}").json()["duration_seconds"] == original_duration

    # 6. Action-item-only participant removal unassigns tasks and deletes participant cleanly
    new_reviewer = next(p for p in part_detail["participants"] if p["name"] == "New Reviewer")
    with session_factory() as session:
        session.add(
            ActionItem(
                meeting_id=eng_id,
                assignee_id=new_reviewer["id"],
                description="Temporary task assigned to New Reviewer",
            )
        )
        session.commit()

    without_reviewer = [
        {"id": p["id"], "name": p["name"]}
        for p in part_detail["participants"]
        if p["id"] != new_reviewer["id"]
    ]
    r_rm_reviewer = client.patch(
        f"/api/v1/meetings/{eng_id}",
        json={"participants": without_reviewer},
    )
    assert r_rm_reviewer.status_code == 200
    after_rm = r_rm_reviewer.json()
    assert all(p["id"] != new_reviewer["id"] for p in after_rm["participants"])
    temp_task = next(
        t for t in after_rm["action_items"] if t["description"] == "Temporary task assigned to New Reviewer"
    )
    assert temp_task["assignee_id"] is None
    assert temp_task["assignee"] is None

    # 7. Nonexistent meeting & null non-nullable field
    assert client.patch("/api/v1/meetings/999999", json={"title": "Missing"}).status_code == 404
    assert client.patch(f"/api/v1/meetings/{eng_id}", json={"title": None}).status_code == 422


def test_delete_meeting_cascades_preserves_others_and_respects_seed_history(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, db_path = seeded_api_env

    meetings = client.get("/api/v1/meetings").json()["items"]
    target_id = next(m["id"] for m in meetings if m["title"] == "Engineering Weekly Standup")
    preserved_id = next(m["id"] for m in meetings if m["title"] == "Client Discovery Call")

    del_resp = client.delete(f"/api/v1/meetings/{target_id}")
    assert del_resp.status_code == 204
    assert del_resp.content == b""

    assert client.get(f"/api/v1/meetings/{target_id}").status_code == 404
    assert client.delete(f"/api/v1/meetings/{target_id}").status_code == 404
    assert client.get(f"/api/v1/meetings/{preserved_id}").status_code == 200

    # Verify cascade cleanup & seed idempotency on an independent reopened engine
    reopened_engine = create_db_engine(f"sqlite:///{db_path}")
    reopened_factory = create_session_factory(reopened_engine)
    try:
        with reopened_factory() as session:
            for tbl in (
                "participants",
                "transcript_segments",
                "meeting_summaries",
                "action_items",
                "meeting_chapters",
                "key_topics",
            ):
                cnt = session.execute(
                    text(f"SELECT COUNT(*) FROM {tbl} WHERE meeting_id = :mid"),
                    {"mid": target_id},
                ).scalar_one()
                assert cnt == 0

            # Running seed again must NOT re-insert the deleted meeting
            seed_report = run_seed(session)
            assert seed_report.applied is False
            assert seed_report.counts["meetings"] == 7
            assert session.get(Meeting, target_id) is None
            assert session.get(Meeting, preserved_id) is not None
    finally:
        reopened_engine.dispose()


def test_source_filter_and_combined_queries_before_pagination(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    # Create one manual meeting and one uploaded meeting alongside the 8 seeded meetings
    manual_resp = client.post(
        "/api/v1/meetings",
        json={
            "title": "Manual Alpha Review",
            "meeting_date": "2026-12-12T10:00:00Z",
            "duration_seconds": 300,
        },
    )
    assert manual_resp.status_code == 201

    uploaded_resp = client.post(
        "/api/v1/meetings/import/file",
        data={
            "title": "Uploaded Alpha Review",
            "meeting_date": "2026-12-12T11:00:00Z",
        },
        files={
            "file": (
                "alpha.txt",
                b"[00:00] Alex: Uploaded test transcript line.",
                "text/plain",
            )
        },
    )
    assert uploaded_resp.status_code == 201

    # Filter by seeded -> 8 seeded items
    seeded_only = client.get("/api/v1/meetings", params={"source": "seeded", "page_size": 5})
    assert seeded_only.status_code == 200
    assert seeded_only.json()["total"] == 8
    assert seeded_only.json()["total_pages"] == 2
    assert all(m["source"] == "seeded" for m in seeded_only.json()["items"])

    # Filter by manual & uploaded combined with title search
    manual_only = client.get(
        "/api/v1/meetings", params={"source": "manual", "search": "Alpha"}
    )
    assert manual_only.status_code == 200
    assert manual_only.json()["total"] == 1
    assert manual_only.json()["items"][0]["title"] == "Manual Alpha Review"

    uploaded_only = client.get(
        "/api/v1/meetings", params={"source": "uploaded", "search": "Alpha"}
    )
    assert uploaded_only.status_code == 200
    assert uploaded_only.json()["total"] == 1
    assert uploaded_only.json()["items"][0]["title"] == "Uploaded Alpha Review"

    # Invalid source must fail cleanly with 422
    assert client.get("/api/v1/meetings", params={"source": "zoom"}).status_code == 422


def test_phase13_search_wildcards_date_bounds_equal_dates_and_participant_directory(
    seeded_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = seeded_api_env

    # 1. Distinct dataset-wide participant directory lookup (independent of page_size=1)
    dir_resp = client.get("/api/v1/meetings/participants")
    assert dir_resp.status_code == 200
    dir_body = dir_resp.json()
    assert dir_body["total"] >= 6
    names = [item["name"] for item in dir_body["items"]]
    assert len(names) == len({n.lower() for n in names})
    assert "Alex Morgan" in names
    alex_entry = next(item for item in dir_body["items"] if item["name"] == "Alex Morgan")
    assert alex_entry["meeting_count"] >= 2

    # Participant search by name or email substring
    email_search = client.get(
        "/api/v1/meetings/participants", params={"search": "northstarworks"}
    )
    assert email_search.status_code == 200
    assert email_search.json()["total"] >= 1

    # 2. Literal LIKE wildcard escaping & whitespace handling in title search
    wildcard_m1 = client.post(
        "/api/v1/meetings",
        json={
            "title": "100% Reliability_Check Review",
            "meeting_date": "2026-12-13T12:00:00Z",
            "duration_seconds": 600,
            "participants": [{"name": "Alex Morgan"}],
        },
    )
    wildcard_m2 = client.post(
        "/api/v1/meetings",
        json={
            "title": "Equal Timestamp TIE-A",
            "meeting_date": "2026-12-13T12:00:00Z",
            "duration_seconds": 600,
            "participants": [{"name": "Alex Morgan"}],
        },
    )
    assert wildcard_m1.status_code == 201 and wildcard_m2.status_code == 201

    pct_search = client.get("/api/v1/meetings", params={"search": "  100% Reliability_Check  "})
    assert pct_search.status_code == 200
    assert pct_search.json()["total"] == 1
    assert pct_search.json()["items"][0]["title"] == "100% Reliability_Check Review"

    # A literal '%' must NOT act as wildcard matching unrelated meetings
    only_pct = client.get("/api/v1/meetings", params={"search": "%"})
    assert only_pct.status_code == 200
    assert only_pct.json()["total"] == 1

    # 3. Equal-date deterministic ordering (newest vs oldest tie-breaker by id)
    newest_resp = client.get("/api/v1/meetings", params={"sort": "newest", "page_size": 2})
    oldest_resp = client.get("/api/v1/meetings", params={"sort": "oldest", "page_size": 2})
    assert newest_resp.status_code == 200 and oldest_resp.status_code == 200
    assert newest_resp.json()["items"][0]["id"] > newest_resp.json()["items"][1]["id"]
    assert oldest_resp.json()["items"][0]["meeting_date"] <= oldest_resp.json()["items"][1]["meeting_date"]

    # 4. Inclusive UTC calendar boundary (2026-12-13 includes 12:00:00Z) + invalid date rejection
    same_day = client.get(
        "/api/v1/meetings",
        params={"date_from": "2026-12-13", "date_to": "2026-12-13"},
    )
    assert same_day.status_code == 200
    assert same_day.json()["total"] == 2

    invalid_dates = client.get(
        "/api/v1/meetings",
        params={"date_from": "2026-12-15", "date_to": "2026-12-01"},
    )
    assert invalid_dates.status_code == 422

    # 5. Combined filtering + no duplicate rows
    combined = client.get(
        "/api/v1/meetings",
        params={
            "search": "Reliability",
            "participant": "Alex Morgan",
            "source": "manual",
            "date_from": "2026-12-01",
            "date_to": "2026-12-31",
            "sort": "newest",
        },
    )
    assert combined.status_code == 200
    assert combined.json()["total"] == 1
    ids = [item["id"] for item in combined.json()["items"]]
    assert len(ids) == len(set(ids))
