"""Seed fixture 7: Customer Feedback Session."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import EMILY_CARTER, JESSICA_LEE, RACHEL_BROOKS, SARAH_CHEN
from app.seeds.types import (
    ActionItemSeed,
    ChapterSeed,
    MeetingSeed,
    ParticipantSeed,
    SummarySeed,
    TopicSeed,
)

_PRIYA_NAIR = ParticipantSeed(
    name="Priya Nair",
    role="Director of Customer Operations, Beacon HealthTech",
    email="priya.nair@beaconhealthtech.example.com",
    avatar_color="#f97316",
)

_SEGMENTS = build_segments(
    [
        ("Emily Carter", 0, "Hi Priya, thank you for joining our early-adopter feedback session. We'd love candid feedback on what worked well and what felt clunky over your past two weeks."),
        ("Priya Nair", 400, "Happy to help, Emily. Overall, my team loves having searchable transcripts and action items side by side instead of digging through email threads."),
        ("Sarah Chen", 350, "Which parts of the workspace did your coordinators open most often after client onboarding calls?"),
        ("Priya Nair", 400, "Definitely the Action Items panel and the Meeting Overview at the top. Managers scan the overview in ten seconds and verify every owner has a due date."),
        ("Jessica Lee", 450, "Did anyone struggle with editing overview text or adding a new action item manually after a call?"),
        ("Priya Nair", 400, "Adding an action item was intuitive, though two coordinators asked if they could leave an action item unassigned initially while deciding who takes it."),
        ("Sarah Chen", 350, "Great confirmation—we intentionally support unassigned action items and let you assign a participant later."),
        ("Rachel Brooks", 400, "What about filtering the Meetings Library? Were your managers able to find specific customer calls quickly?"),
        ("Priya Nair", 450, "Title search worked great, and filtering by participant helped when looking up calls Rachel or I joined. One wish: remember the active sort order when navigating back."),
        ("Jessica Lee", 350, "Ah, preserving search and filter query parameters in the URL so hitting Back from Meeting Detail doesn't reset your filters—very smart."),
        ("Sarah Chen", 350, "Agreed, syncing library filters with URL search parameters makes browser Back navigation feel instantaneous and natural."),
        ("Emily Carter", 500, "Priya, how did your team react to meetings that had pasted transcripts without an audio file?"),
        ("Priya Nair", 400, "At first someone thought the play button was broken, until they noticed the simulated timer advancing the active transcript line cleanly."),
        ("Jessica Lee", 350, "That validates adding a clear 'Simulated Playback' label in the player bar so users immediately understand why audio isn't playing."),
        ("Priya Nair", 350, "Yes, a clear badge removes any confusion right away."),
        ("Rachel Brooks", 450, "Did your team try uploading `.txt` files exported from your support bridge?"),
        ("Priya Nair", 400, "Yes, three coordinators uploaded plain text transcripts. One file had `[HH:MM:SS]` hour prefixes on a ninety-minute call and worked fine, while another lacked timestamps."),
        ("Sarah Chen", 350, "Good data point. When timestamps are missing in pasted notes, our parser will generate sensible sequential millisecond intervals automatically."),
        ("Priya Nair", 450, "Another small friction point: when renaming a meeting title inline or in the edit modal, someone accidentally saved whitespace once."),
        ("Sarah Chen", 300, "We've locked that down at both the UI validation and SQLite constraint layers—blank titles are rejected cleanly with a helpful inline message."),
        ("Emily Carter", 450, "How useful were the timestamped chapters for jumping around long onboarding reviews?"),
        ("Priya Nair", 400, "Very useful! New hires love clicking straight to the 'Escalation Rules' chapter instead of reading forty minutes of warm-up chatter."),
        ("Jessica Lee", 350, "Were four or five chapters the sweet spot, or did people want finer-grained splits?"),
        ("Priya Nair", 350, "Three to five chapters per call is ideal. Too many chapters starts looking like a duplicate transcript."),
        ("Rachel Brooks", 450, "Looking ahead, what single optional capability would save your team the most time once core workflows are rolled out?"),
        ("Priya Nair", 400, "Exporting a meeting summary and action items to Markdown so team leads can paste directly into our internal Notion wiki."),
        ("Sarah Chen", 350, "Markdown and TXT export is already top of our post-mandatory enhancements list right after core stability."),
        ("Emily Carter", 450, "Any concerns around deleting old test meetings? Did your admins feel confident deleting sample calls?"),
        ("Priya Nair", 350, "Yes, the confirmation dialog prevented accidental clicks, and deleting test calls didn't clutter anything else."),
        ("Emily Carter", 400, "Let's recap our follow-ups from today. I already sent the coordinator feedback survey summary on Monday."),
        ("Jessica Lee", 350, "I'll add URL query-parameter persistence notes and the Simulated Playback badge update to the frontend spec by Thursday."),
        ("Sarah Chen", 350, "I'll make sure our transcript parser test suite explicitly includes `[HH:MM:SS]` hour-long timestamps and timestamp-less fallback text."),
        ("Rachel Brooks", 350, "I'll follow up with Priya in two weeks once the Markdown export milestone is scheduled."),
        ("Emily Carter", 300, "And I'll share the updated training tips doc with Beacon HealthTech's coordinators tomorrow."),
        ("Priya Nair", 300, "Thank you all—really appreciate how fast you turn feedback into concrete improvements."),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Customer Feedback Session",
    description=(
        "Candid two-week early-adopter feedback review with Beacon HealthTech covering library filter "
        "persistence, simulated playback clarity, chapter granularity, and Markdown export demand."
    ),
    meeting_date=datetime(2026, 11, 26, 16, 0, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(EMILY_CARTER, SARAH_CHEN, JESSICA_LEE, RACHEL_BROOKS, _PRIYA_NAIR),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "Beacon HealthTech praised side-by-side transcripts and action items plus 3-5 chapter navigation, "
            "while requesting URL-persisted library filters, clearer Simulated Playback labeling, `[HH:MM:SS]` "
            "import support, and future Markdown export."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Top Value Drivers:** Side-by-side overview, action-item checklist, and 3-5 chronological chapters.\n"
            "- **Usability Friction:** Hitting Back from a meeting resets library filters; transcript-only playback "
            "needed a clearer 'Simulated Playback' label; blank title edge case raised.\n"
            "- **Import & Export Needs:** Support `[HH:MM:SS]` timestamps and timestamp-free text imports; Markdown "
            "export is top post-core request for wiki pasting.\n\n"
            "### Decisions Made\n"
            "- Persist library search/filter params in URL query string.\n"
            "- Keep chapters concise (3-5 per call) and include `[HH:MM:SS]` + fallback cases in parser tests.\n\n"
            "### Next Steps\n"
            "- Update UI spec for URL filters and playback badge, expand parser test cases, share coordinator tips, "
            "and follow up on Markdown export timing."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Distribute two-week coordinator feedback survey summary to product team.",
            assignee_name="Emily Carter",
            due_date=date(2026, 11, 23),
            is_completed=True,
            completed_at=datetime(2026, 11, 23, 18, 30, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Share updated coordinator training tips doc with Beacon HealthTech team.",
            assignee_name="Emily Carter",
            due_date=date(2026, 11, 27),
            is_completed=True,
            completed_at=datetime(2026, 11, 27, 15, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Add URL filter persistence and Simulated Playback badge updates to UI specs.",
            assignee_name="Jessica Lee",
            due_date=date(2026, 12, 3),
            is_completed=True,
            completed_at=datetime(2026, 12, 3, 19, 10, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Add [HH:MM:SS] and timestamp-less fallback cases to transcript parser test plan.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 10),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Follow up with Priya Nair once Markdown export milestone is scheduled.",
            assignee_name="Rachel Brooks",
            due_date=date(2026, 12, 15),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Core Workspace Adoption & Library Filters",
            description="How coordinators use action items, overview, and URL-persisted library filters.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[10].end_ms,
        ),
        ChapterSeed(
            title="Simulated Playback & Transcript Upload Edge Cases",
            description="Validating simulated playback clarity, [HH:MM:SS] parsing, and blank-title guards.",
            start_ms=_SEGMENTS[11].start_ms,
            end_ms=_SEGMENTS[19].end_ms,
        ),
        ChapterSeed(
            title="Chapters, Deletion Safety & Markdown Export",
            description="Optimal chapter density, safe delete confirmation, and Notion export demand.",
            start_ms=_SEGMENTS[20].start_ms,
            end_ms=_SEGMENTS[28].end_ms,
        ),
        ChapterSeed(
            title="Customer Follow-Up Commitments",
            description="Closing recap of spec updates, parser test coverage, and customer follow-up.",
            start_ms=_SEGMENTS[29].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("URL Filter Persistence", "Keeping library search and filters intact across navigation.", 0),
        TopicSeed("Simulated Playback UX", "Labeling transcript-only playback clearly in the player bar.", 1),
        TopicSeed("Transcript Format Edge Cases", "Handling [HH:MM:SS] timestamps and un-timestamped notes.", 2),
        TopicSeed("Markdown Export Demand", "Copying meeting summaries and tasks into Notion wikis.", 3),
    ),
)
