"""Seed fixture 5: Marketing Strategy Review."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import (
    EMILY_CARTER,
    MICHAEL_RIVERA,
    RACHEL_BROOKS,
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
        ("Michael Rivera", 0, "Thanks everyone for joining the December marketing strategy review. Today we're reviewing Q4 campaign attribution and locking our Q1 messaging pillars."),
        ("Rachel Brooks", 400, "From sales conversations, prospects respond strongest when we lead with post-meeting actionability rather than generic transcription accuracy."),
        ("Michael Rivera", 350, "That matches our landing page heatmap. Visitors spend twice as long on the interactive notebook preview compared to the raw audio section."),
        ("Emily Carter", 450, "Customer onboarding data backs that up—teams that adopt the action-item checklist in week one renew at a much higher rate."),
        ("Sarah Chen", 400, "Are we still framing our core positioning around 'AI meeting notes you can actually act on' for Q1?"),
        ("Michael Rivera", 350, "Yes, pillar one is Actionable Summaries, pillar two is Instant Transcript Search, and pillar three is Zero-Friction Import."),
        ("Rachel Brooks", 400, "Zero-friction import resonates hugely with mid-market ops teams who don't want to wait six weeks for calendar OAuth approvals."),
        ("Michael Rivera", 350, "Exactly. Highlighting paste-and-upload transcripts alongside optional recordings turns an IT blocker into a five-minute self-serve trial."),
        ("Emily Carter", 500, "Let's look at our November webinar funnel. We had four hundred registrations, one hundred eighty attendees, and twenty-four demo requests."),
        ("Michael Rivera", 350, "The conversion from attendee to demo was thirteen percent, which beat our ten percent target, though follow-up emails took three days to go out."),
        ("Rachel Brooks", 350, "My team felt that delay. By day three, attendees had forgotten half the Q&A examples we showed live."),
        ("Emily Carter", 400, "What if we publish the webinar's own interactive transcript summary link in the follow-up email within two hours of ending?"),
        ("Michael Rivera", 350, "Love that idea—using our own product's meeting recap structure as the webinar follow-up asset proves the value immediately."),
        ("Sarah Chen", 450, "Also check our compliance wording before publishing customer quotes: make sure every quote uses approved anonymized company names or fictional examples."),
        ("Michael Rivera", 350, "Already on our editorial checklist. No unapproved customer logos or real client data anywhere in public marketing collateral."),
        ("Rachel Brooks", 500, "Turning to Q1 content calendar: what assets do account managers get in January?"),
        ("Michael Rivera", 350, "Two interactive product walkthrough decks, one two-page operations buyer guide, and three comparison one-pagers."),
        ("Emily Carter", 400, "Can we add a one-page onboarding checklist for customer success to hand off right after contract signature?"),
        ("Michael Rivera", 350, "Yes, let's fold that into the January asset sprint so sales and CS share consistent terminology."),
        ("Sarah Chen", 450, "Make sure the buyer guide explicitly clarifies which integrations are live versus on the roadmap so prospects never feel misled."),
        ("Rachel Brooks", 350, "Totally agree. Transparent scope builds way more trust during technical discovery calls."),
        ("Michael Rivera", 500, "Let's check paid acquisition spend. Our LinkedIn lead-gen tests had a forty-two dollar cost per lead, while search terms averaged twenty-nine dollars."),
        ("Sarah Chen", 350, "Are search leads converting to qualified pipeline at the same rate as LinkedIn?"),
        ("Rachel Brooks", 400, "Better, actually—people searching 'searchable meeting notes' already have an active pain point and book discovery calls faster."),
        ("Michael Rivera", 350, "Let's shift twenty percent of our January LinkedIn budget into high-intent search keywords around meeting notes and action item tracking."),
        ("Emily Carter", 450, "Will we run a dedicated customer advocacy campaign in February to collect pilot stories?"),
        ("Michael Rivera", 350, "Yes, once three Q1 pilot accounts hit thirty days of active usage, Emily and I will co-author anonymized case studies."),
        ("Sarah Chen", 400, "Before we wrap up, let's verify all deliverables and dates. Rachel, did the November sales win-loss notes get uploaded?"),
        ("Rachel Brooks", 300, "Yes, I shared the compiled Q4 win-loss summary deck in the marketing folder on Tuesday."),
        ("Michael Rivera", 350, "Awesome. I'll finalize the Q1 messaging guide with the three pillars by next Thursday."),
        ("Emily Carter", 350, "I'll draft the post-signature customer onboarding one-pager by next Friday."),
        ("Rachel Brooks", 350, "I'll pull the top ten prospect questions from recent discovery calls to sharpen the buyer guide FAQ by Wednesday."),
        ("Sarah Chen", 350, "And I'll review the buyer guide integration disclosures before it goes to design."),
        ("Michael Rivera", 300, "We also should set up UTM tracking templates for the January search campaigns, though we can assign an owner once our agency retainer renews."),
        ("Emily Carter", 300, "Sounds great. Thanks everyone, productive review!"),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Marketing Strategy Review",
    description=(
        "Monthly marketing and GTM review evaluating Q4 webinar and paid channel attribution, "
        "locking Q1 messaging pillars, and aligning January sales/CS enablement collateral."
    ),
    meeting_date=datetime(2026, 12, 4, 19, 0, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(MICHAEL_RIVERA, RACHEL_BROOKS, EMILY_CARTER, SARAH_CHEN),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "Marketing, product, sales, and CS reviewed Q4 funnel performance (13% webinar-to-demo conversion, "
            "$29 search CPL vs $42 LinkedIn CPL) and locked three Q1 messaging pillars centered on actionable "
            "summaries, instant transcript search, and zero-friction transcript import."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Positioning Pillars:** Actionable Summaries, Instant Transcript Search, and Zero-Friction Import.\n"
            "- **Webinar Funnel:** November webinar drew 400 registrations, 180 attendees, and 24 demo requests (13%); "
            "three-day email lag hurt momentum.\n"
            "- **Channel Efficiency:** High-intent search ($29 CPL) outperformed LinkedIn ($42 CPL) in pipeline quality.\n\n"
            "### Decisions Made\n"
            "- Reallocate 20% of January LinkedIn spend toward high-intent search terms.\n"
            "- Publish webinar follow-ups within 2 hours using the product's own meeting recap format.\n"
            "- Disclose roadmap vs. live integrations transparently in the Q1 buyer guide.\n\n"
            "### Next Steps\n"
            "- Finalize Q1 messaging guide, draft CS onboarding one-pager, compile prospect FAQ items, and review disclosures."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Upload compiled Q4 sales win-loss summary deck to shared marketing folder.",
            assignee_name="Rachel Brooks",
            due_date=date(2026, 12, 1),
            is_completed=True,
            completed_at=datetime(2026, 12, 1, 16, 45, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Finalize Q1 messaging guide covering the three positioning pillars.",
            assignee_name="Michael Rivera",
            due_date=date(2026, 12, 10),
            is_completed=True,
            completed_at=datetime(2026, 12, 10, 17, 15, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Pull top ten prospect questions from recent discovery calls for buyer guide FAQ.",
            assignee_name="Rachel Brooks",
            due_date=date(2026, 12, 9),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Draft post-signature customer onboarding one-pager for CS handoff.",
            assignee_name="Emily Carter",
            due_date=date(2026, 12, 11),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Review Q1 buyer guide integration disclosures for scope accuracy.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 12, 14),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Create standardized UTM tracking templates for January paid search campaigns.",
            assignee_name=None,
            due_date=date(2026, 12, 21),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Q1 Positioning Pillars & Messaging",
            description="Aligning around actionable summaries, search, and friction-free transcript import.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[7].end_ms,
        ),
        ChapterSeed(
            title="Webinar Attribution & Follow-Up Speed",
            description="Reviewing November conversion metrics and 2-hour recap workflow.",
            start_ms=_SEGMENTS[8].start_ms,
            end_ms=_SEGMENTS[14].end_ms,
        ),
        ChapterSeed(
            title="Enablement Assets & Paid Budget Shift",
            description="January content deliverables and shifting 20% LinkedIn spend to search.",
            start_ms=_SEGMENTS[15].start_ms,
            end_ms=_SEGMENTS[26].end_ms,
        ),
        ChapterSeed(
            title="Deliverables & Action Item Check-In",
            description="Confirming owners and due dates across marketing, sales, and CS.",
            start_ms=_SEGMENTS[27].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("Q1 Messaging Pillars", "Actionable summaries, search, and manual transcript import.", 0),
        TopicSeed("Webinar Conversion Funnel", "13% attendee-to-demo conversion and faster recap emails.", 1),
        TopicSeed("Paid Channel Reallocation", "Moving 20% LinkedIn budget to high-intent search.", 2),
        TopicSeed("Sales & CS Enablement", "Buyer guide, onboarding one-pager, and transparent disclosures.", 3),
    ),
)
