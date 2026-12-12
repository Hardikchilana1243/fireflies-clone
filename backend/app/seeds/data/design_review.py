"""Seed fixture 6: UI/UX Design Review."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import ALEX_MORGAN, JESSICA_LEE, SARAH_CHEN
from app.seeds.types import (
    ActionItemSeed,
    ChapterSeed,
    MeetingSeed,
    SummarySeed,
    TopicSeed,
)

_SEGMENTS = build_segments(
    [
        ("Jessica Lee", 0, "Hi Alex and Sarah, thanks for reviewing the Fireflies-inspired workspace mockups today. Let's inspect navigation, library density, and the meeting detail layout."),
        ("Sarah Chen", 400, "Excited to see the latest pass. Start with the left sidebar—did you keep navigation focused without adding noisy marketing banners?"),
        ("Jessica Lee", 350, "Yes, the left rail has Meetings, Notebooks/Uploads, Action Items, Settings placeholder, and a clean workspace profile pill at the bottom."),
        ("Alex Morgan", 400, "Nice. Notice how clean the active route indicator is—the subtle violet highlight mirrors Fireflies without overpowering the neutral canvas."),
        ("Jessica Lee", 350, "I used an indigo-violet accent for active states, primary CTAs, and the currently playing transcript segment highlight."),
        ("Sarah Chen", 450, "Let's check the Meetings Library table. What metadata columns appear on each row?"),
        ("Jessica Lee", 350, "Meeting title, date and time, formatted duration, participant avatar chips, source badge—like Seeded or Uploaded—and a quick delete action on hover."),
        ("Alex Morgan", 400, "Wait—for keyboard users, make sure the delete action isn't only visible on mouse hover. Keep it reachable via focus or a clean actions menu."),
        ("Jessica Lee", 300, "Great catch. I'll use a persistent subtle three-dot menu button on every row so keyboard and touch users get the exact same actions."),
        ("Sarah Chen", 450, "How do the library search and filter controls behave above the list?"),
        ("Jessica Lee", 350, "We have a top search bar for meeting title, a participant filter dropdown, a date range selector, and a recency sort toggle."),
        ("Alex Morgan", 400, "Let's also show active filter chips with a single 'Clear filters' button when no meetings match, so users aren't confused by an empty table."),
        ("Jessica Lee", 350, "Already designed that empty state—it distinguishes 'No meetings yet' from 'No meetings match your filters'."),
        ("Sarah Chen", 500, "Now let's walk through the Meeting Detail workspace. How are the transcript, summary, and media player arranged?"),
        ("Jessica Lee", 350, "At the top is a breadcrumb back to Meetings, editable meeting title, date/duration pills, participant chips, and an Edit Metadata button."),
        ("Jessica Lee", 350, "Below that is the split workspace: left side has tabs or panels for AI Summary, Action Items, Chapters, and Key Topics; right side holds the searchable transcript."),
        ("Alex Morgan", 400, "Wait—having Chapters and Key Topics accessible without hiding the Summary is super helpful. Can Chapters sit cleanly in a collapsible sidebar or sub-tab?"),
        ("Jessica Lee", 350, "On wide screens we show a compact Chapters & Topics rail on the left, Summary & Action Items in the center, and Transcript on the right."),
        ("Sarah Chen", 400, "And clicking a chapter timestamp should seek the player AND scroll the transcript straight to that section, right?"),
        ("Alex Morgan", 300, "Yes, both chapter clicks and transcript segment clicks dispatch the same `seekToMs(start_ms)` action on the shared player controller."),
        ("Jessica Lee", 450, "Let's inspect the docked bottom media player bar. It displays play/pause, skip back 10s, skip forward 10s, seek scrubber, elapsed/total time, and playback speed."),
        ("Sarah Chen", 350, "What speeds should we support? `1x`, `1.25x`, `1.5x`, and `2x` cover ninety-nine percent of meeting review workflows."),
        ("Alex Morgan", 350, "Agreed. And both HTML5 audio/video and the simulated playback timer support those four speeds deterministically."),
        ("Jessica Lee", 400, "I also added an 'Auto-scroll' toggle chip in the transcript header—if a user manually scrolls up to read earlier notes, auto-scroll pauses instead of fighting them."),
        ("Sarah Chen", 350, "That's a huge quality-of-life detail. Nothing is more annoying than a transcript yanking your scroll position while reading."),
        ("Alex Morgan", 450, "Let's check transcript search highlighting. How are matched substrings styled?"),
        ("Jessica Lee", 350, "Matched phrases get an amber highlight pill, and the currently focused match gets a stronger orange ring with prev/next chevron buttons."),
        ("Sarah Chen", 400, "What about notifications and confirmations? Deleting a meeting or failing an API call needs clear feedback."),
        ("Jessica Lee", 350, "We'll use Sonner toast notifications in the bottom-right for create, update, delete, and task completion feedback, plus a confirmation modal before deleting a meeting."),
        ("Alex Morgan", 400, "Let's double check contrast ratios on muted timestamps and participant pills to make sure everything meets WCAG AA contrast."),
        ("Jessica Lee", 350, "I bumped the timestamp gray from slate-400 to slate-500 on white surfaces so contrast stays above 4.5:1."),
        ("Sarah Chen", 450, "Love the rigor. Let's lock action items for this design review. Jessica, you already shared the Figma-equivalent layout specs earlier this week, right?"),
        ("Jessica Lee", 300, "Yes, the core color token sheet was published on Tuesday."),
        ("Jessica Lee", 350, "I'll update the library rows with the keyboard-accessible three-dot menu and empty-filter states by tomorrow."),
        ("Alex Morgan", 350, "I'll document the shared `seekToMs` and auto-scroll pause state contract for Phase 15 implementation."),
        ("Sarah Chen", 350, "And I'll sign off on the final Meeting Detail copy and placeholder labels for live-bot settings by Friday."),
        ("Jessica Lee", 300, "Great, thanks both—I'll post the updated component screenshots in the design channel tonight."),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="UI/UX Design Review",
    description=(
        "Design critique covering Fireflies-inspired sidebar navigation, Meetings Library row density, "
        "three-pane Meeting Detail layout, docked media player bar, and WCAG AA accessibility details."
    ),
    meeting_date=datetime(2026, 12, 1, 17, 30, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(JESSICA_LEE, SARAH_CHEN, ALEX_MORGAN),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "The design review finalized the Fireflies-inspired navigation shell, keyboard-accessible library "
            "row actions, three-pane detail layout, docked media player controls (1x-2x), auto-scroll pause UX, "
            "and WCAG AA contrast adjustments."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Navigation & Library:** Clean left sidebar rail, inline participant chips, source badges, and "
            "explicit empty-state differentiation between no meetings and no filter matches.\n"
            "- **Accessibility Fixes:** Replace hover-only delete icons with a persistent three-dot menu and "
            "darken muted timestamps to `slate-500` for WCAG AA contrast.\n"
            "- **Detail Workspace & Player:** Left Chapters/Topics rail, center Summary/Tasks, right searchable "
            "Transcript with auto-scroll pause toggle, and docked bottom player (`1x`, `1.25x`, `1.5x`, `2x`).\n\n"
            "### Decisions Made\n"
            "- Unify chapter and transcript clicks through a shared `seekToMs(start_ms)` action.\n"
            "- Use Sonner toasts for mutation feedback and a confirmation modal for meeting deletion.\n\n"
            "### Next Steps\n"
            "- Update library row actions and empty states, document shared player sync state, and sign off on "
            "placeholder copy."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Publish core indigo-violet color token and typography specification sheet.",
            assignee_name="Jessica Lee",
            due_date=date(2026, 11, 30),
            is_completed=True,
            completed_at=datetime(2026, 11, 30, 19, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Replace hover-only row delete icon with keyboard-accessible menu and empty-filter state.",
            assignee_name="Jessica Lee",
            due_date=date(2026, 12, 3),
            is_completed=True,
            completed_at=datetime(2026, 12, 3, 16, 20, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Document shared seekToMs and transcript auto-scroll pause state contract.",
            assignee_name="Alex Morgan",
            due_date=date(2026, 12, 8),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Sign off on Meeting Detail copy and live-bot/integration placeholder labels.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 5),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Sidebar Shell & Meetings Library Density",
            description="Left rail items, avatar chips, persistent row menu, and filter empty states.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[12].end_ms,
        ),
        ChapterSeed(
            title="Three-Pane Detail Layout & Chapter Seeking",
            description="Arranging Chapters/Topics, Summary/Tasks, and Transcript with unified seeking.",
            start_ms=_SEGMENTS[13].start_ms,
            end_ms=_SEGMENTS[19].end_ms,
        ),
        ChapterSeed(
            title="Docked Player, Search Highlights & Accessibility",
            description="Playback speeds, auto-scroll pause, match rings, Sonner toasts, and AA contrast.",
            start_ms=_SEGMENTS[20].start_ms,
            end_ms=_SEGMENTS[30].end_ms,
        ),
        ChapterSeed(
            title="Design Sign-Off & Action Items",
            description="Reviewing completed token specs and follow-up design tasks.",
            start_ms=_SEGMENTS[31].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("Meetings Library Accessibility", "Persistent action menu and WCAG AA timestamp contrast.", 0),
        TopicSeed("Three-Pane Workspace", "Balancing chapters, AI summary, tasks, and transcript.", 1),
        TopicSeed("Player Controls & Auto-Scroll", "1x-2x speeds and pausing auto-scroll on manual scroll.", 2),
        TopicSeed("Transcript Match Highlighting", "Amber match highlights with active focus ring navigation.", 3),
    ),
)
