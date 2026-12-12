"""Seed fixture 4: Sprint Planning — Sprint 24."""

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
        ("Sarah Chen", 0, "Welcome to Sprint 24 planning. We have ten working days and three big objectives: meeting CRUD APIs, transcript upload parsing, and library UI wiring."),
        ("Alex Morgan", 400, "Let's check capacity first. Everyone is available full-time except James is out Friday afternoon for a dentist appointment."),
        ("James Wilson", 350, "Yep, just two hours Friday afternoon. Shouldn't affect my sprint commitment."),
        ("Sarah Chen", 400, "Great. Ticket one is the Meetings List endpoint with title search, participant filter, date range filter, recency sort, and pagination."),
        ("James Wilson", 350, "I'll estimate that at three story points. Since our indexes on meeting_date and participant name are ready, query filtering will be straightforward."),
        ("Alex Morgan", 400, "Make sure participant filtering handles partial case-insensitive name matching cleanly without duplicating meeting rows in the join."),
        ("James Wilson", 350, "Good catch—I'll use an EXISTS subquery or DISTINCT on meetings.id so multi-participant matches never duplicate a meeting card."),
        ("Sarah Chen", 450, "Ticket two is Meeting Create via pasted text or uploaded `.txt` transcript."),
        ("Alex Morgan", 350, "Let's keep the parser modular in a dedicated service module so unit tests can cover malformed timestamps and missing speaker labels directly."),
        ("Jessica Lee", 450, "On the frontend, I want the Create Meeting modal to let users either paste text directly or drag-and-drop a `.txt` file into the textarea."),
        ("Sarah Chen", 350, "Yes, plus a clean inline validation banner if the transcript is empty or exceeds our upload size limit."),
        ("Alex Morgan", 400, "What size limit feels sensible for `.txt` transcript uploads? Two megabytes is hundreds of pages of dialogue."),
        ("Sarah Chen", 300, "Two megabytes is plenty. Let's enforce that on both frontend validation and backend multipart upload."),
        ("Jessica Lee", 500, "Ticket three is the Meeting Detail shell—can we agree on the API payload shape for `GET /api/v1/meetings/{id}`?"),
        ("Alex Morgan", 350, "Returning the meeting metadata, participants, summary, action items, chapters, key topics, and ordered transcript segments in one detail payload keeps initial load fast."),
        ("James Wilson", 400, "Agreed, using `selectinload` in SQLAlchemy prevents N+1 queries when fetching all six relationships."),
        ("Jessica Lee", 400, "And if a newly created meeting has `summary: null`, the UI will show a clean 'Generate or add summary' card instead of crashing."),
        ("Sarah Chen", 450, "Ticket four is Action Item CRUD—add, edit description/due date/assignee, toggle completion, and delete."),
        ("James Wilson", 350, "Remember our database constraint requires `completed_at` to be non-null when `is_completed` is true, and null when false."),
        ("Alex Morgan", 300, "The service layer will set `completed_at = utc_now()` on complete and clear it to `None` on reopen automatically."),
        ("Jessica Lee", 450, "That makes the frontend checkbox super clean—just send `is_completed: true` or `false` via PATCH and render the returned timestamp."),
        ("Sarah Chen", 500, "Ticket five is Meeting Edit and Delete—editing title, date, participants, and confirming deletion with a clean modal."),
        ("Alex Morgan", 400, "When editing participants, let's check our participant deletion policy: speakers referenced by transcript segments cannot be removed silently."),
        ("James Wilson", 350, "Right, the API should return a clear 409 Conflict message if a user tries to remove an active transcript speaker, while allowing unreferenced participants to be removed."),
        ("Jessica Lee", 400, "On the UI edit modal, we can disable the remove button with a tooltip 'Referenced in transcript' so users don't even hit an error."),
        ("Sarah Chen", 350, "Smart UX. Both UI guardrails and backend 409 enforcement keep data rock-solid."),
        ("Alex Morgan", 500, "Let's review Sprint 24 testing expectations. Every endpoint needs Pytest integration coverage including invalid payloads and 404/409 cases."),
        ("James Wilson", 350, "I'll also verify that deleting a meeting via `DELETE /api/v1/meetings/{id}` removes all child rows in SQLite."),
        ("Sarah Chen", 400, "And let's make sure our existing 34 foundation and model tests keep passing alongside the new API tests."),
        ("Jessica Lee", 400, "I'll pair with Alex on the TypeScript API client types once the Pydantic schemas are finalized."),
        ("Sarah Chen", 450, "Let's lock Sprint 24 commitments. I closed out the Sprint 23 backlog triage yesterday."),
        ("James Wilson", 350, "I'll build the Pydantic schemas, Meetings List/Detail endpoints, and `selectinload` queries by Wednesday."),
        ("Alex Morgan", 350, "I'll implement the transcript parser service, upload validation, and Action Item PATCH logic by Thursday."),
        ("Jessica Lee", 350, "I'll deliver the Create Meeting modal and Meeting Edit participant guardrail UI specs by Friday."),
        ("Sarah Chen", 350, "I'll write the Sprint 24 QA acceptance scenarios for search, filters, and 409 speaker conflict handling by Monday."),
        ("Alex Morgan", 300, "Let's kick off Sprint 24. Ping in `#eng-standup` once the schema PR is up for review."),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Sprint Planning — Sprint 24",
    description=(
        "Sprint 24 estimation and technical alignment for meeting CRUD REST endpoints, "
        "transcript upload parsing, action item completion semantics, and participant removal guards."
    ),
    meeting_date=datetime(2026, 12, 7, 17, 0, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(SARAH_CHEN, ALEX_MORGAN, JAMES_WILSON, JESSICA_LEE),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "The team scoped Sprint 24 around Meetings List/Detail/CRUD APIs, a modular 2MB-capped transcript "
            "parser, Action Item completion handling, and 409 Conflict guardrails for referenced speakers."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Meetings List & Detail:** Use `EXISTS`/distinct queries to prevent duplicate rows during participant "
            "filtering and `selectinload` to load detail relationships without N+1 queries.\n"
            "- **Transcript Upload:** Cap `.txt` uploads at 2MB on both client and server with a standalone parser module.\n"
            "- **Action Items & Participants:** Service layer automatically sets/clears `completed_at`; UI disables removing "
            "speakers referenced in transcripts while backend returns HTTP 409 if attempted.\n\n"
            "### Decisions Made\n"
            "- Enforce 2MB maximum `.txt` transcript upload limit.\n"
            "- Return single consolidated detail payload for `GET /api/v1/meetings/{id}`.\n\n"
            "### Next Steps\n"
            "- Implement Pydantic schemas and list/detail queries, build transcript parser and action item PATCH service, "
            "and write Sprint 24 QA acceptance scenarios."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Complete Sprint 23 backlog triage and carry-over cleanup.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 6),
            is_completed=True,
            completed_at=datetime(2026, 12, 6, 18, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Implement Pydantic schemas and Meetings List/Detail endpoints with selectinload.",
            assignee_name="James Wilson",
            due_date=date(2026, 12, 16),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Build modular transcript parser service with 2MB limit and Action Item PATCH logic.",
            assignee_name="Alex Morgan",
            due_date=date(2026, 12, 17),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Deliver Create Meeting modal and participant guardrail UI specifications.",
            assignee_name="Jessica Lee",
            due_date=date(2026, 12, 18),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Author Sprint 24 QA acceptance scenarios for search, filters, and 409 conflict checks.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 14),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Capacity Check & Meetings List Filtering",
            description="Sprint 24 availability and duplicate-free participant/date filtering design.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[6].end_ms,
        ),
        ChapterSeed(
            title="Transcript Upload & Meeting Detail Payload",
            description="Modular text parser, 2MB limit, and selectinload detail response.",
            start_ms=_SEGMENTS[7].start_ms,
            end_ms=_SEGMENTS[16].end_ms,
        ),
        ChapterSeed(
            title="Action Items & Speaker Deletion Guardrails",
            description="Server-managed completed_at timestamps and HTTP 409 speaker protection.",
            start_ms=_SEGMENTS[17].start_ms,
            end_ms=_SEGMENTS[25].end_ms,
        ),
        ChapterSeed(
            title="Testing Standards & Sprint Commitments",
            description="Pytest integration expectations and task assignments.",
            start_ms=_SEGMENTS[26].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("Meetings List Querying", "Search, participant EXISTS filters, and recency pagination.", 0),
        TopicSeed("Transcript Upload Parser", "2MB upload cap and modular parsing service.", 1),
        TopicSeed("Action Item State Sync", "Automatic completed_at management on PATCH.", 2),
        TopicSeed("Speaker Integrity Guardrails", "Preventing removal of referenced transcript speakers.", 3),
    ),
)
