"""Seed fixture 3: Client Discovery Call."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import EMILY_CARTER, RACHEL_BROOKS, SARAH_CHEN
from app.seeds.types import (
    ActionItemSeed,
    ChapterSeed,
    MeetingSeed,
    ParticipantSeed,
    SummarySeed,
    TopicSeed,
)

_DANIEL_FOSTER = ParticipantSeed(
    name="Daniel Foster",
    role="VP of Operations, Meridian Logistics",
    email="daniel.foster@meridianlogistics.example.com",
    avatar_color="#ef4444",
)

_HANNAH_PARK = ParticipantSeed(
    name="Hannah Park",
    role="Operations Analyst, Meridian Logistics",
    email=None,  # Intentionally omits email to exercise optional participant email
    avatar_color="#0ea5e9",
)

_SEGMENTS = build_segments(
    [
        ("Rachel Brooks", 0, "Hi Daniel and Hannah, thanks for making time today. We'd love to learn how Meridian Logistics currently captures and shares operational call notes."),
        ("Daniel Foster", 450, "Thanks Rachel. We run about thirty carrier and warehouse review calls a week, and right now notes live in scattered Google Docs."),
        ("Hannah Park", 400, "The biggest pain for me is tracking follow-up commitments. Someone promises a rate sheet update on Tuesday, and by Friday nobody remembers who owns it."),
        ("Sarah Chen", 450, "That's a very common workflow bottleneck. How many people typically join those weekly operations calls?"),
        ("Daniel Foster", 350, "Usually four to eight people—regional hub leads, dispatch coordinators, and sometimes external freight brokers."),
        ("Emily Carter", 450, "When you review a past meeting, are you mostly looking for a high-level summary or exact quotes from the transcript?"),
        ("Hannah Park", 400, "Both, honestly. Leadership reads the executive summary and action items, while dispatchers search the transcript for exact shipment IDs or SLA commitments."),
        ("Sarah Chen", 350, "Do your teams already have call recordings or raw transcripts from existing tools that they'd want to centralize?"),
        ("Daniel Foster", 450, "Yes, our telephony provider exports plain text transcripts with speaker names and timestamps, and some calls have MP3 recordings."),
        ("Rachel Brooks", 400, "That maps cleanly to our manual transcript import and upload workflow, plus synchronized playback when audio is available."),
        ("Hannah Park", 450, "Wait—if a call doesn't have an audio recording attached, can we still click around the transcript and review chapters?"),
        ("Sarah Chen", 350, "Yes, our workspace provides simulated playback for transcript-only meetings so chapters, timestamps, and active line tracking still work seamlessly."),
        ("Daniel Foster", 500, "What about security and access? For this evaluation phase, does everyone on my operations team need individual logins?"),
        ("Rachel Brooks", 350, "During the initial pilot workspace evaluation, we use a streamlined single-workspace setup without complex SSO provisioning so your team can test workflows right away."),
        ("Daniel Foster", 400, "That actually helps us pilot faster. Our IT team takes six weeks to approve new OAuth apps."),
        ("Emily Carter", 450, "Hannah, when you assign action items today, do you track due dates and completion status inside the meeting doc?"),
        ("Hannah Park", 400, "We try to bold names and dates, but nothing prevents someone from marking a task done without context or losing track of unassigned items."),
        ("Sarah Chen", 350, "In our notebook, action items live in a structured checklist bound to the meeting—each task supports an optional assignee, due date, and completion toggle."),
        ("Hannah Park", 350, "Can we also filter the main meeting library by who attended a call? Like finding every meeting Daniel was on last month?"),
        ("Sarah Chen", 300, "Yes, the meetings library supports searching by title plus filtering by participant and date range, sorted by recency."),
        ("Daniel Foster", 500, "Let's talk timeline. We have a regional hub kickoff in mid-January and want our team reviewing pilot transcripts before then."),
        ("Rachel Brooks", 350, "If we send over a pilot evaluation checklist this week and walk through five of your anonymized transcripts next Wednesday, does that fit your schedule?"),
        ("Daniel Foster", 350, "Wednesday morning works well for me. Hannah, can you sanitize five recent carrier review transcripts?"),
        ("Hannah Park", 350, "Yes, I'll strip out client pricing details and export them as plain text files by Monday afternoon."),
        ("Emily Carter", 400, "Once Hannah shares those files, I'll prepare an onboarding walkthrough tailored to dispatch and carrier review calls."),
        ("Sarah Chen", 450, "Any specific summary format Meridian prefers—bulleted decisions or narrative paragraphs?"),
        ("Daniel Foster", 350, "A short two-sentence executive overview at the top, followed by bulleted decisions and next steps works best for our VPs."),
        ("Sarah Chen", 300, "Great, that matches our overview-plus-structured-notes model cleanly."),
        ("Rachel Brooks", 400, "I'll send the pilot evaluation recap and security FAQ right after this call."),
        ("Daniel Foster", 350, "Also, please include a ballpark timeline for when Markdown export might be ready, since our weekly ops digest uses Markdown."),
        ("Rachel Brooks", 300, "Will do—I'll note Markdown export as a post-core enhancement in the recap."),
        ("Emily Carter", 350, "Hannah, feel free to email me directly if any transcript timestamp formatting looks unusual before Monday."),
        ("Hannah Park", 300, "Will do, thanks Emily. Looking forward to testing this next week."),
        ("Rachel Brooks", 350, "Before we hang up, let's confirm next steps: I already sent the NDA countersignature yesterday."),
        ("Daniel Foster", 300, "Confirmed, our legal team received it."),
        ("Rachel Brooks", 350, "Awesome. I'll share the pilot evaluation recap by tomorrow, Hannah will send five sanitized transcripts Monday, and Emily will prep the dispatch walkthrough for Wednesday."),
        ("Daniel Foster", 300, "Thanks everyone, talk on Wednesday."),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Client Discovery Call",
    description=(
        "Discovery session with Meridian Logistics covering weekly carrier/warehouse call workflows, "
        "transcript search pain points, action item ownership, and pilot evaluation next steps."
    ),
    meeting_date=datetime(2026, 12, 9, 15, 0, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(RACHEL_BROOKS, SARAH_CHEN, EMILY_CARTER, _DANIEL_FOSTER, _HANNAH_PARK),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "Meridian Logistics runs roughly 30 operational calls weekly and currently loses follow-up "
            "accountability across scattered Google Docs. The team agreed to a Wednesday pilot walkthrough "
            "using five sanitized plain-text transcripts."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Current Pain Points:** Action items and SLA commitments get buried in unstructured docs; "
            "dispatchers need fast transcript search while leadership needs concise summaries.\n"
            "- **Input Formats:** Existing telephony exports provide speaker-labeled text transcripts and occasional MP3s; "
            "simulated playback covers transcript-only calls.\n"
            "- **Preferred Summary Format:** Short two-sentence executive overview plus bulleted decisions and next steps.\n\n"
            "### Decisions Made\n"
            "- Proceed with a single-workspace pilot evaluation without blocking on enterprise SSO.\n"
            "- Hold pilot walkthrough next Wednesday morning using five anonymized carrier review transcripts.\n\n"
            "### Next Steps\n"
            "- Send pilot recap & Markdown export timeline note, provide sanitized transcripts Monday, and prepare "
            "a dispatch-focused onboarding walkthrough."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Deliver countersigned mutual NDA to Meridian Logistics legal contact.",
            assignee_name="Rachel Brooks",
            due_date=date(2026, 12, 8),
            is_completed=True,
            completed_at=datetime(2026, 12, 8, 17, 30, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Send pilot evaluation recap, security FAQ, and Markdown export timeline note.",
            assignee_name="Rachel Brooks",
            due_date=date(2026, 12, 10),
            is_completed=True,
            completed_at=datetime(2026, 12, 10, 14, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Sanitize five recent carrier review transcripts and export as plain text files.",
            assignee_name="Hannah Park",
            due_date=date(2026, 12, 14),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Prepare tailored dispatch and carrier review onboarding walkthrough for Wednesday.",
            assignee_name="Emily Carter",
            due_date=date(2026, 12, 16),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Confirm executive summary format template for Meridian pilot workspace.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 15),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Current Workflows & Operational Pain Points",
            description="Meridian's 30 weekly carrier calls and challenges with scattered Google Docs.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[7].end_ms,
        ),
        ChapterSeed(
            title="Transcript Import, Playback & Library Filtering",
            description="Handling text-only calls, simulated playback, and participant/date filtering.",
            start_ms=_SEGMENTS[8].start_ms,
            end_ms=_SEGMENTS[19].end_ms,
        ),
        ChapterSeed(
            title="Pilot Timeline & Summary Format Preferences",
            description="Scheduling the Wednesday walkthrough and aligning on executive overview style.",
            start_ms=_SEGMENTS[20].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("Operational Call Workflows", "Tracking carrier reviews across 4-8 attendees.", 0),
        TopicSeed("Action Item Accountability", "Structured assignees, due dates, and completion status.", 1),
        TopicSeed("Transcript-Only Playback", "Simulated playback and chapter navigation without audio.", 2),
        TopicSeed("Pilot Walkthrough Plan", "Evaluating five anonymized carrier transcripts.", 3),
    ),
)
