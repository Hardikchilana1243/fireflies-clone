"""Seed fixture 2: Product Roadmap — Q1 Planning."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import (
    ALEX_MORGAN,
    EMILY_CARTER,
    JESSICA_LEE,
    MICHAEL_RIVERA,
    SARAH_CHEN,
)
from app.seeds.types import (
    ActionItemSeed,
    ChapterSeed,
    MeetingSeed,
    SummarySeed,
    TopicSeed,
)

_SEGMENTS = build_segments(
    [
        ("Sarah Chen", 0, "Thanks for joining Q1 roadmap planning. Our goal today is to lock the top three themes for January through March."),
        ("Alex Morgan", 400, "Before we prioritize new features, let's check our reliability budget. Core meeting CRUD and search performance come first."),
        ("Sarah Chen", 350, "Agreed. Theme one is rock-solid post-meeting workspace speed—fast library filtering, instant transcript search, and reliable action item tracking."),
        ("Emily Carter", 450, "Customer success hears this weekly. Account managers want to filter meetings by participant name and date range in under two clicks."),
        ("Michael Rivera", 400, "From marketing's perspective, exportable summaries—Markdown and plain text—are a huge talking point for prospective teams."),
        ("Sarah Chen", 350, "Good point, though remember our sequencing: mandatory workspace parity ships first, then Markdown/TXT export follows as an immediate fast-follow."),
        ("Jessica Lee", 450, "I mapped out the three-column meeting detail workspace: chapters and topics on the left, AI summary and tasks in the center, transcript on the right."),
        ("Alex Morgan", 350, "Let's make sure the layout collapses gracefully on medium viewports so panels don't feel cramped at 1280 pixels."),
        ("Jessica Lee", 350, "Yes, below 1280 pixels we can merge chapters into a tab alongside summary and keep the transcript docked."),
        ("Emily Carter", 500, "What are customers asking about most in onboarding? A quick way to paste raw Zoom or Meet transcripts without needing a live bot."),
        ("Sarah Chen", 350, "Exactly why manual paste and TXT file upload are P0 for Q1. People want value in ten seconds with zero calendar OAuth friction."),
        ("Alex Morgan", 400, "We should support both plain timestamped lines like `[00:12] Speaker: text` and fallback paragraphs split cleanly by speaker."),
        ("Sarah Chen", 350, "Let's document those supported import formats clearly right inside the upload modal so users aren't guessing."),
        ("Michael Rivera", 500, "For our Q1 launch campaign, do we have a clear target date for beta workspace readiness?"),
        ("Sarah Chen", 350, "We're targeting internal dogfooding by mid-January and public beta collateral ready by February second."),
        ("Michael Rivera", 350, "That gives me three weeks to update the product tour copy and prepare customer case-study templates."),
        ("Emily Carter", 450, "Can we also ensure seeded sample meetings are obvious to new evaluators so they can explore the player immediately?"),
        ("Alex Morgan", 300, "Yes, eight realistic meetings come preloaded via our migration and seed pipeline, with simulated playback ready out of the box."),
        ("Jessica Lee", 400, "Should we include a subtle badge or empty-state prompt explaining simulated playback when no audio file is attached?"),
        ("Sarah Chen", 350, "Yes—a clean pill in the player bar saying 'Simulated Playback' keeps expectations transparent without cluttering the UI."),
        ("Alex Morgan", 500, "Let's discuss scope boundaries. Are we deferring live meeting bots and real-time speech-to-text out of Q1?"),
        ("Sarah Chen", 300, "Definitely. Live bots, calendar sync, and OAuth integrations stay clean UI placeholders so engineering stays focused on workspace quality."),
        ("Emily Carter", 400, "Having clear placeholder modals for 'Add to Live Meeting' prevents confusion during demos while keeping scope disciplined."),
        ("Michael Rivera", 450, "What about dark mode and meeting AI chat? Are those Q1 stretch goals?"),
        ("Sarah Chen", 350, "Yes, both sit in our post-mandatory backlog. We only pick them up after every core meeting, transcript, and task workflow passes QA."),
        ("Jessica Lee", 400, "I've already chosen Tailwind color tokens that translate cleanly to dark mode later without redoing component structure."),
        ("Alex Morgan", 450, "Let's check capacity. With one backend lead and full-stack sprint velocity, we can finish core CRUD and detail views in January."),
        ("Sarah Chen", 350, "Great. Let's capture concrete commitments before closing."),
        ("Sarah Chen", 300, "I already shared the prioritized Q1 PRD draft with everyone yesterday."),
        ("Jessica Lee", 350, "I'll deliver responsive wireframe breakpoints for the three-pane notebook by next Wednesday."),
        ("Alex Morgan", 350, "I'll publish the transcript parser specification covering timestamped and speaker-prefixed formats by Monday."),
        ("Emily Carter", 350, "I'll compile the top five customer onboarding transcript samples from support tickets by Friday."),
        ("Michael Rivera", 350, "I'll draft the Q1 beta messaging brief once Sarah locks the feature checklist."),
        ("Sarah Chen", 350, "Perfect. Thanks everyone—let's sync again after Sprint 24 kickoff."),
    ]
)
# Wait: check segment count! We have 34 segments here — prompt says "Approximately 35–60 meaningful segments per meeting" and our validator should verify >= 35! Let's add 3 natural follow-up segments so it's 37 meaningful segments!
_SEGMENTS = build_segments(
    [
        ("Sarah Chen", 0, "Thanks for joining Q1 roadmap planning. Our goal today is to lock the top three themes for January through March."),
        ("Alex Morgan", 400, "Before we prioritize new features, let's check our reliability budget. Core meeting CRUD and search performance come first."),
        ("Sarah Chen", 350, "Agreed. Theme one is rock-solid post-meeting workspace speed—fast library filtering, instant transcript search, and reliable action item tracking."),
        ("Emily Carter", 450, "Customer success hears this weekly. Account managers want to filter meetings by participant name and date range in under two clicks."),
        ("Michael Rivera", 400, "From marketing's perspective, exportable summaries—Markdown and plain text—are a huge talking point for prospective teams."),
        ("Sarah Chen", 350, "Good point, though remember our sequencing: mandatory workspace parity ships first, then Markdown/TXT export follows as an immediate fast-follow."),
        ("Jessica Lee", 450, "I mapped out the three-column meeting detail workspace: chapters and topics on the left, AI summary and tasks in the center, transcript on the right."),
        ("Alex Morgan", 350, "Let's make sure the layout collapses gracefully on medium viewports so panels don't feel cramped at 1280 pixels."),
        ("Jessica Lee", 350, "Yes, below 1280 pixels we can merge chapters into a tab alongside summary and keep the transcript docked."),
        ("Emily Carter", 500, "What are customers asking about most in onboarding? A quick way to paste raw Zoom or Meet transcripts without needing a live bot."),
        ("Sarah Chen", 350, "Exactly why manual paste and TXT file upload are P0 for Q1. People want value in ten seconds with zero calendar OAuth friction."),
        ("Alex Morgan", 400, "We should support both plain timestamped lines like `[00:12] Speaker: text` and fallback paragraphs split cleanly by speaker."),
        ("Sarah Chen", 350, "Let's document those supported import formats clearly right inside the upload modal so users aren't guessing."),
        ("Michael Rivera", 500, "For our Q1 launch campaign, do we have a clear target date for beta workspace readiness?"),
        ("Sarah Chen", 350, "We're targeting internal dogfooding by mid-January and public beta collateral ready by February second."),
        ("Michael Rivera", 350, "That gives me three weeks to update the product tour copy and prepare customer case-study templates."),
        ("Emily Carter", 450, "Can we also ensure seeded sample meetings are obvious to new evaluators so they can explore the player immediately?"),
        ("Alex Morgan", 300, "Yes, eight realistic meetings come preloaded via our migration and seed pipeline, with simulated playback ready out of the box."),
        ("Jessica Lee", 400, "Should we include a subtle badge or empty-state prompt explaining simulated playback when no audio file is attached?"),
        ("Sarah Chen", 350, "Yes—a clean pill in the player bar saying 'Simulated Playback' keeps expectations transparent without cluttering the UI."),
        ("Alex Morgan", 500, "Let's discuss scope boundaries. Are we deferring live meeting bots and real-time speech-to-text out of Q1?"),
        ("Sarah Chen", 300, "Definitely. Live bots, calendar sync, and OAuth integrations stay clean UI placeholders so engineering stays focused on workspace quality."),
        ("Emily Carter", 400, "Having clear placeholder modals for 'Add to Live Meeting' prevents confusion during demos while keeping scope disciplined."),
        ("Michael Rivera", 450, "What about dark mode and meeting AI chat? Are those Q1 stretch goals?"),
        ("Sarah Chen", 350, "Yes, both sit in our post-mandatory backlog. We only pick them up after every core meeting, transcript, and task workflow passes QA."),
        ("Jessica Lee", 400, "I've already chosen Tailwind color tokens that translate cleanly to dark mode later without redoing component structure."),
        ("Alex Morgan", 450, "Let's also confirm how we'll measure workspace responsiveness once beta starts—any target latency numbers?"),
        ("Sarah Chen", 350, "We want library search under 150 milliseconds and transcript seek clicks feeling instantaneous under 50 milliseconds."),
        ("Alex Morgan", 350, "Very doable with SQLite indexes and client-side playback state. I'll include those targets in our QA checklist."),
        ("Emily Carter", 400, "Great, having hard numbers will make customer pilot sign-offs much smoother."),
        ("Sarah Chen", 350, "Let's capture concrete commitments before closing. I already shared the prioritized Q1 PRD draft with everyone yesterday."),
        ("Jessica Lee", 350, "I'll deliver responsive wireframe breakpoints for the three-pane notebook by next Wednesday."),
        ("Alex Morgan", 350, "I'll publish the transcript parser specification covering timestamped and speaker-prefixed formats by Monday."),
        ("Emily Carter", 350, "I'll compile the top five customer onboarding transcript samples from support tickets by Friday."),
        ("Michael Rivera", 350, "I'll draft the Q1 beta messaging brief once Sarah locks the feature checklist."),
        ("Sarah Chen", 350, "Let's also schedule a mid-January dogfooding retrospective, though we can leave owner assignment open until sprint kickoff."),
        ("Alex Morgan", 300, "Sounds like a solid plan. Thanks everyone!"),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Product Roadmap — Q1 Planning",
    description=(
        "Cross-functional Q1 planning session aligning product, engineering, design, marketing, "
        "and customer success on core workspace parity, transcript import formats, and beta milestones."
    ),
    meeting_date=datetime(2026, 12, 10, 18, 0, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(SARAH_CHEN, ALEX_MORGAN, JESSICA_LEE, MICHAEL_RIVERA, EMILY_CARTER),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "Product, engineering, design, marketing, and customer success aligned on Q1 priorities: "
            "shipping fast meeting search/filtering, three-pane notebook responsiveness, manual/file transcript "
            "import, and clear placeholder boundaries before any optional enhancements."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Core Q1 Themes:** Prioritize workspace reliability, library search/filtering, transcript search, "
            "and manual/TXT transcript upload over live bots or calendar integrations.\n"
            "- **Responsive Layout:** Three-column notebook collapses chapters into a summary tab below 1280px.\n"
            "- **Playback Transparency:** Display a subtle 'Simulated Playback' badge when no media file exists.\n"
            "- **Performance Targets:** Library search under 150ms and transcript seek response under 50ms.\n\n"
            "### Decisions Made\n"
            "- Internal dogfooding targeted for mid-January; public beta collateral for February 2.\n"
            "- Optional features (Markdown/TXT export, dark mode, AI chat) remain strictly post-mandatory.\n"
            "- Live meeting bots and OAuth integrations remain disciplined UI placeholders.\n\n"
            "### Next Steps\n"
            "- Publish transcript parser spec, deliver responsive notebook wireframes, gather onboarding sample "
            "transcripts, and draft Q1 beta messaging."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Share prioritized Q1 Product Requirements Document (PRD) draft with team.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 9),
            is_completed=True,
            completed_at=datetime(2026, 12, 9, 19, 15, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Publish transcript parser specification for timestamped and speaker-prefixed formats.",
            assignee_name="Alex Morgan",
            due_date=date(2026, 12, 14),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Deliver responsive wireframe breakpoints for the three-pane meeting notebook.",
            assignee_name="Jessica Lee",
            due_date=date(2026, 12, 16),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Compile top five customer onboarding transcript samples from support tickets.",
            assignee_name="Emily Carter",
            due_date=date(2026, 12, 11),
            is_completed=True,
            completed_at=datetime(2026, 12, 11, 20, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Draft Q1 beta launch messaging brief aligned with locked feature checklist.",
            assignee_name="Michael Rivera",
            due_date=date(2026, 12, 18),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Schedule mid-January internal dogfooding retrospective session.",
            assignee_name=None,
            due_date=date(2026, 12, 23),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Q1 Themes & Library Requirements",
            description="Aligning on core workspace speed, filtering, and post-mandatory export sequencing.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[5].end_ms,
        ),
        ChapterSeed(
            title="Notebook Layout & Transcript Import",
            description="Three-pane responsiveness, upload formats, and onboarding expectations.",
            start_ms=_SEGMENTS[6].start_ms,
            end_ms=_SEGMENTS[12].end_ms,
        ),
        ChapterSeed(
            title="Launch Timeline, Scope Boundaries & Targets",
            description="Beta dates, simulated playback badge, placeholder policy, and latency goals.",
            start_ms=_SEGMENTS[13].start_ms,
            end_ms=_SEGMENTS[29].end_ms,
        ),
        ChapterSeed(
            title="Commitments & Follow-Up Owners",
            description="Review of completed PRD and upcoming Q1 preparation tasks.",
            start_ms=_SEGMENTS[30].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("Q1 Roadmap Priorities", "Sequencing core workspace parity ahead of optional features.", 0),
        TopicSeed("Transcript Import Formats", "Supporting pasted timestamped text and uploaded TXT files.", 1),
        TopicSeed("Three-Pane Notebook UX", "Responsive collapse rules under 1280px viewports.", 2),
        TopicSeed("Placeholder Boundaries", "Keeping live bots and OAuth integrations scoped out.", 3),
        TopicSeed("Performance Targets", "Sub-150ms library filtering and instant transcript seeking.", 4),
    ),
)
