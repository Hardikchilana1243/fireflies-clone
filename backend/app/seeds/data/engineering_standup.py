"""Seed fixture 1: Engineering Weekly Standup (planned sample recording candidate)."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import ALEX_MORGAN, JAMES_WILSON, JESSICA_LEE, SARAH_CHEN
from app.seeds.types import (
    ActionItemSeed,
    ChapterSeed,
    MeetingSeed,
    SummarySeed,
    TopicSeed,
)

_SEGMENTS = build_segments(
    [
        ("Alex Morgan", 0, "Morning everyone. Let's keep today's engineering weekly standup focused on the database layer, search indexing, and upcoming API milestones."),
        ("James Wilson", 450, "Sounds good. On the backend, I finished wiring SQLite foreign key enforcement per connection and verified cascade deletion on meeting records."),
        ("Alex Morgan", 350, "Nice. Did the composite foreign key check catch cross-meeting speaker mismatches cleanly?"),
        ("James Wilson", 400, "Yes, SQLite rejects cross-meeting speakers and assignees with an integrity error immediately, while still permitting unassigned action items."),
        ("Sarah Chen", 500, "That helps a lot for the transcript import flow. Users often paste raw notes before assigning owners."),
        ("Jessica Lee", 450, "From the UI side, I reviewed the spacing for the meetings library rows so participant chips don't wrap awkwardly on narrower laptops."),
        ("Alex Morgan", 400, "Great. How many participant avatars are we showing inline before collapsing into a count badge?"),
        ("Jessica Lee", 350, "Three initials badges inline, and anything beyond three shows a plus-N pill with a hover tooltip listing everyone."),
        ("Sarah Chen", 500, "I like that. Let's make sure the tooltip also works via keyboard focus for accessibility."),
        ("Jessica Lee", 300, "Agreed, I'll add focus-visible ring states and keyboard trigger support in the component specs today."),
        ("James Wilson", 600, "Moving to Alembic migrations, I tested both upgrade head and downgrade base on an isolated database file."),
        ("Alex Morgan", 350, "Any surprises with SQLite batch alterations or custom column types?"),
        ("James Wilson", 400, "Using render_as_batch keeps future column changes safe, and our UTCDateTime decorator renders as standard DateTime in migration scripts."),
        ("Alex Morgan", 450, "Good call keeping historical migrations independent from runtime model helpers."),
        ("Sarah Chen", 550, "What about latency on the meeting list query once we have a few dozen transcripts stored?"),
        ("James Wilson", 400, "We added composite indexes on meeting_date, title, participant names, and transcript start_ms. For Phase 5 pagination, queries stay under two milliseconds."),
        ("Alex Morgan", 400, "Let's still add an integration test seeding fifty meetings once the list API lands so we verify query plans early."),
        ("James Wilson", 350, "Already on my checklist for next week. Also, I noticed Starlette emits a deprecation warning with our current httpx client."),
        ("Alex Morgan", 350, "Noted, let's leave httpx pinned for now since it's stable across FastAPI TestClient and revisit when Starlette stabilizes httpx2."),
        ("Sarah Chen", 650, "Switching topics to player synchronization: are we aligned on storing millisecond timestamps everywhere?"),
        ("Alex Morgan", 300, "Yes, integer milliseconds in SQLite and REST payloads, and the frontend converts to floating seconds right at the HTML5 audio element boundary."),
        ("Jessica Lee", 400, "That avoids rounding drift when users click a transcript line to seek. Does simulated playback use the same millisecond counter?"),
        ("Alex Morgan", 350, "Exactly. Whether real audio is attached or we fall back to the simulated timer, the transcript highlighter consumes the exact same currentTimeMs state."),
        ("Sarah Chen", 450, "Awesome. For the demo milestone, can we adapt this standup later into a short sample audio recording?"),
        ("Alex Morgan", 350, "Yes, let's earmark Engineering Weekly Standup as our Phase 15 sample recording candidate once we record original audio."),
        ("Jessica Lee", 500, "One question on transcript search: when a user searches a word inside a meeting, do we jump to the first match automatically?"),
        ("Sarah Chen", 350, "Let's highlight every match inline, show a match counter like one of four, and provide previous/next buttons to jump between hits."),
        ("Jessica Lee", 300, "That matches what power users expect in long meeting transcripts without hijacking scroll on every keystroke."),
        ("James Wilson", 550, "Before we wrap up, I also set up a versioned seed_history table so repeated seed runs never duplicate meetings or reset user edits."),
        ("Alex Morgan", 350, "Critical detail. If someone deletes a seeded meeting during testing, running the seed script again must respect that deletion."),
        ("James Wilson", 300, "Verified. Once the initial seed key is recorded, subsequent runs print current counts and exit cleanly."),
        ("Sarah Chen", 500, "Let's confirm action items before we sign off. James, you've already wrapped the Alembic migration setup, right?"),
        ("James Wilson", 300, "Yes, the initial schema migration and downgrade verification are already complete."),
        ("Alex Morgan", 350, "I'll write the API pagination and filter query specification for Phase 5 by Friday."),
        ("Jessica Lee", 350, "I'll finalize the keyboard-accessible participant badge tooltip specs by Thursday."),
        ("Sarah Chen", 350, "And I'll draft the sample transcript upload test cases for edge-case speaker labels next Tuesday."),
        ("Alex Morgan", 400, "We also need someone to audit CORS headers against the production preview origin before deployment, which we can assign later."),
        ("Sarah Chen", 300, "Sounds good. Thanks everyone, see you at sprint planning."),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Engineering Weekly Standup",
    description=(
        "Weekly engineering sync covering SQLite foreign key integrity, Alembic migration setup, "
        "millisecond media synchronization, and UI participant badge accessibility. "
        "Designated candidate for a future original sample audio recording in Phase 15."
    ),
    meeting_date=datetime(2026, 12, 11, 16, 30, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(ALEX_MORGAN, SARAH_CHEN, JAMES_WILSON, JESSICA_LEE),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "The engineering team confirmed that SQLite foreign key constraints, composite speaker checks, "
            "and Alembic migrations are ready, aligned on millisecond-based media synchronization, and "
            "finalized UI patterns for participant badges and in-transcript search."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Database & Migrations:** James confirmed SQLite foreign key enforcement, cascade deletes, "
            "batch-friendly Alembic migrations, and idempotent `seed_history` tracking.\n"
            "- **UI Polish & Accessibility:** Jessica presented the 3-badge inline limit with a `+N` popover "
            "and committed to keyboard-accessible tooltips.\n"
            "- **Media Synchronization:** Team agreed on integer milliseconds across DB and API, converting to "
            "seconds only at the HTML5 media boundary, with simulated playback sharing the same state.\n\n"
            "### Decisions Made\n"
            "- Keep `httpx` pinned for FastAPI TestClient stability for now.\n"
            "- Earmark Engineering Weekly Standup as the future Phase 15 original audio recording demo candidate.\n"
            "- Use inline match highlighting with a counter and next/previous navigation for transcript search.\n\n"
            "### Next Steps\n"
            "- Draft Phase 5 API pagination/filter specs, finalize tooltip accessibility specs, and prepare "
            "speaker-label edge-case fixtures."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Complete initial Alembic schema migration and verify downgrade cycle.",
            assignee_name="James Wilson",
            due_date=date(2026, 12, 11),
            is_completed=True,
            completed_at=datetime(2026, 12, 11, 17, 45, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Finalize keyboard-accessible participant badge tooltip specifications.",
            assignee_name="Jessica Lee",
            due_date=date(2026, 12, 17),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Write Phase 5 API pagination and filter query specifications.",
            assignee_name="Alex Morgan",
            due_date=date(2026, 12, 18),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Prepare edge-case speaker-label transcript upload test fixtures.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 15),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Audit production preview CORS origin headers prior to deployment.",
            assignee_name=None,
            due_date=date(2026, 12, 22),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Database Integrity & UI Badge Updates",
            description="Review of SQLite composite foreign keys and participant avatar overflow design.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[9].end_ms,
        ),
        ChapterSeed(
            title="Alembic Migrations & Query Performance",
            description="Batch migration strategy, index coverage, and TestClient dependency notes.",
            start_ms=_SEGMENTS[10].start_ms,
            end_ms=_SEGMENTS[18].end_ms,
        ),
        ChapterSeed(
            title="Media Sync & Transcript Search UX",
            description="Millisecond timestamp alignment, simulated playback, and match navigation.",
            start_ms=_SEGMENTS[19].start_ms,
            end_ms=_SEGMENTS[27].end_ms,
        ),
        ChapterSeed(
            title="Seed Idempotency & Action Item Wrap-Up",
            description="Seed history durability and next-step assignments.",
            start_ms=_SEGMENTS[28].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("SQLite Foreign Keys", "Composite speaker/assignee integrity and cascade deletion.", 0),
        TopicSeed("Alembic Migrations", "Batch-compatible schema evolution and UTCDateTime handling.", 1),
        TopicSeed("Media Synchronization", "Integer millisecond contract for native and simulated playback.", 2),
        TopicSeed("Transcript Search UX", "Inline highlights with match counter and prev/next jumping.", 3),
        TopicSeed("Seed Idempotency", "Durable seed_history tracking preserving user edits and deletions.", 4),
    ),
)
