"""Seed fixture 8: Quarterly Business Review."""

from datetime import date, datetime, timezone

from app.seeds.data._helpers import build_segments
from app.seeds.data.participants import (
    ALEX_MORGAN,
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
        ("Sarah Chen", 0, "Welcome everyone to our Q4 Quarterly Business Review. Let's review product delivery, pipeline health, customer retention, and engineering stability."),
        ("Rachel Brooks", 400, "Starting with revenue and pipeline: we closed eighteen new mid-market pilot accounts in Q4, putting net ARR growth at twenty-four percent quarter-over-quarter."),
        ("Emily Carter", 400, "Retention stayed strong too—gross dollar retention finished at ninety-six percent, and weekly active teams averaged fourteen reviewed meetings per workspace."),
        ("Michael Rivera", 450, "Inbound pipeline grew thirty-one percent thanks to organic search traffic and our November product walkthrough webinar."),
        ("Alex Morgan", 400, "On engineering reliability, uptime across our core API services was ninety-nine point nine-five percent with zero severity-one incidents."),
        ("Sarah Chen", 350, "That's a great baseline heading into Q1. Where did we miss targets or encounter operational bottlenecks during Q4?"),
        ("Rachel Brooks", 450, "Our average pilot cycle stretched from fourteen days to twenty-two days whenever prospects had to wait on calendar OAuth reviews."),
        ("Sarah Chen", 350, "Which directly reinforces why self-serve paste and upload transcript workflows are our top Q1 product investment."),
        ("Emily Carter", 400, "On the support side, twenty percent of tickets were questions about assigning follow-up tasks or searching multi-speaker transcripts."),
        ("Alex Morgan", 350, "Once our normalized SQLite schema, speaker composite keys, and transcript search highlights ship together, those support tickets should drop sharply."),
        ("Michael Rivera", 450, "Let's look at Q4 marketing spend efficiency. Total acquisition cost dropped eighteen percent after shifting budget out of broad display ads."),
        ("Rachel Brooks", 350, "Sales cycle velocity was fastest on inbound leads who came through the interactive product tour before booking a call."),
        ("Sarah Chen", 450, "What are our top company-wide OKRs for Q1? First, ship full Fireflies-grade meeting library and notebook parity in January."),
        ("Alex Morgan", 350, "Engineering objective: zero critical bugs in meeting CRUD, full Pytest coverage across migrations and endpoints, and sub-150ms library queries."),
        ("Emily Carter", 400, "Customer success objective: cut onboarding time to first reviewed meeting under ten minutes and maintain ninety-five percent plus retention."),
        ("Rachel Brooks", 400, "Sales objective: close twenty-five new team workspaces in Q1 and keep pilot duration under fifteen days."),
        ("Michael Rivera", 350, "Marketing objective: publish three anonymized pilot case studies and grow qualified inbound demo requests by twenty-five percent."),
        ("Sarah Chen", 500, "Let's discuss cross-team risks for Q1. Are there any hiring, infrastructure, or deployment dependencies we should flag early?"),
        ("Alex Morgan", 400, "Persistent storage configuration for SQLite in container deployments is critical—we must mount a persistent volume and point DATABASE_URL there."),
        ("Sarah Chen", 350, "Good callout. Let's make sure deployment runbooks explicitly require running Alembic migrations before starting the API server."),
        ("Emily Carter", 400, "Also, if we seed eight realistic sample meetings for demo environments, make sure redeployments never overwrite or duplicate customer data."),
        ("Alex Morgan", 350, "Solved with our `seed_history` tracking table—deployments check the seed key once and leave all user edits and deletions untouched."),
        ("Rachel Brooks", 450, "From sales, our biggest risk is overpromising live calendar bots before Q2. Everyone on the team needs crisp talking points on current scope."),
        ("Michael Rivera", 350, "I'll include a clear 'Current Capabilities vs. Upcoming Roadmap' slide in the Q1 sales enablement deck."),
        ("Sarah Chen", 450, "Let's review budget approvals. Finance cleared one additional QA automation contractor slot starting February first."),
        ("Alex Morgan", 350, "That will help hugely with end-to-end Playwright regression tests across the media player and transcript sync."),
        ("Sarah Chen", 400, "Let's lock QBR action items before wrapping up. Rachel already finalized the Q4 ARR and pilot cohort spreadsheet yesterday."),
        ("Alex Morgan", 350, "I'll publish the persistent volume and Alembic deployment checklist in our engineering runbook by Monday."),
        ("Emily Carter", 350, "I'll roll out the ten-minute self-serve onboarding guide for all new Q1 pilot accounts by Friday."),
        ("Michael Rivera", 350, "I'll add the transparent capability vs. roadmap slide to the Q1 sales enablement deck next week."),
        ("Sarah Chen", 350, "I'll circulate the finalized Q1 company OKR tracker across all leads by Wednesday."),
        ("Rachel Brooks", 350, "We also need an owner for coordinating the February Q1 mid-quarter pipeline audit, which we can assign in January."),
        ("Sarah Chen", 300, "Thanks everyone for a strong Q4—let's make Q1 our cleanest launch yet!"),
    ]
)
# Wait: count segments! That's 33 segments — let's add 3 natural closing/follow-up turns so it's 36 meaningful segments!
_SEGMENTS = build_segments(
    [
        ("Sarah Chen", 0, "Welcome everyone to our Q4 Quarterly Business Review. Let's review product delivery, pipeline health, customer retention, and engineering stability."),
        ("Rachel Brooks", 400, "Starting with revenue and pipeline: we closed eighteen new mid-market pilot accounts in Q4, putting net ARR growth at twenty-four percent quarter-over-quarter."),
        ("Emily Carter", 400, "Retention stayed strong too—gross dollar retention finished at ninety-six percent, and weekly active teams averaged fourteen reviewed meetings per workspace."),
        ("Michael Rivera", 450, "Inbound pipeline grew thirty-one percent thanks to organic search traffic and our November product walkthrough webinar."),
        ("Alex Morgan", 400, "On engineering reliability, uptime across our core API services was ninety-nine point nine-five percent with zero severity-one incidents."),
        ("Sarah Chen", 350, "That's a great baseline heading into Q1. Where did we miss targets or encounter operational bottlenecks during Q4?"),
        ("Rachel Brooks", 450, "Our average pilot cycle stretched from fourteen days to twenty-two days whenever prospects had to wait on calendar OAuth reviews."),
        ("Sarah Chen", 350, "Which directly reinforces why self-serve paste and upload transcript workflows are our top Q1 product investment."),
        ("Emily Carter", 400, "On the support side, twenty percent of tickets were questions about assigning follow-up tasks or searching multi-speaker transcripts."),
        ("Alex Morgan", 350, "Once our normalized SQLite schema, speaker composite keys, and transcript search highlights ship together, those support tickets should drop sharply."),
        ("Michael Rivera", 450, "Let's look at Q4 marketing spend efficiency. Total acquisition cost dropped eighteen percent after shifting budget out of broad display ads."),
        ("Rachel Brooks", 350, "Sales cycle velocity was fastest on inbound leads who came through the interactive product tour before booking a call."),
        ("Sarah Chen", 450, "What are our top company-wide OKRs for Q1? First, ship full Fireflies-grade meeting library and notebook parity in January."),
        ("Alex Morgan", 350, "Engineering objective: zero critical bugs in meeting CRUD, full Pytest coverage across migrations and endpoints, and sub-150ms library queries."),
        ("Emily Carter", 400, "Customer success objective: cut onboarding time to first reviewed meeting under ten minutes and maintain ninety-five percent plus retention."),
        ("Rachel Brooks", 400, "Sales objective: close twenty-five new team workspaces in Q1 and keep pilot duration under fifteen days."),
        ("Michael Rivera", 350, "Marketing objective: publish three anonymized pilot case studies and grow qualified inbound demo requests by twenty-five percent."),
        ("Sarah Chen", 500, "Let's discuss cross-team risks for Q1. Are there any hiring, infrastructure, or deployment dependencies we should flag early?"),
        ("Alex Morgan", 400, "Persistent storage configuration for SQLite in container deployments is critical—we must mount a persistent volume and point DATABASE_URL there."),
        ("Sarah Chen", 350, "Good callout. Let's make sure deployment runbooks explicitly require running Alembic migrations before starting the API server."),
        ("Emily Carter", 400, "Also, if we seed eight realistic sample meetings for demo environments, make sure redeployments never overwrite or duplicate customer data."),
        ("Alex Morgan", 350, "Solved with our `seed_history` tracking table—deployments check the seed key once and leave all user edits and deletions untouched."),
        ("Rachel Brooks", 450, "From sales, our biggest risk is overpromising live calendar bots before Q2. Everyone on the team needs crisp talking points on current scope."),
        ("Michael Rivera", 350, "I'll include a clear 'Current Capabilities vs. Upcoming Roadmap' slide in the Q1 sales enablement deck."),
        ("Sarah Chen", 450, "Let's review budget approvals. Finance cleared one additional QA automation contractor slot starting February first."),
        ("Alex Morgan", 350, "That will help hugely with end-to-end Playwright regression tests across the media player and transcript sync."),
        ("Emily Carter", 400, "Will the QA contractor also test edge cases like deleting meetings while playback is active or searching special characters?"),
        ("Alex Morgan", 300, "Yes, we'll add those regression scenarios into the Playwright suite before beta."),
        ("Sarah Chen", 450, "Let's lock QBR action items before wrapping up. Rachel already finalized the Q4 ARR and pilot cohort spreadsheet yesterday."),
        ("Alex Morgan", 350, "I'll publish the persistent volume and Alembic deployment checklist in our engineering runbook by Monday."),
        ("Emily Carter", 350, "I'll roll out the ten-minute self-serve onboarding guide for all new Q1 pilot accounts by Friday."),
        ("Michael Rivera", 350, "I'll add the transparent capability vs. roadmap slide to the Q1 sales enablement deck next week."),
        ("Sarah Chen", 350, "I'll circulate the finalized Q1 company OKR tracker across all leads by Wednesday."),
        ("Rachel Brooks", 350, "We also need an owner for coordinating the February Q1 mid-quarter pipeline audit, which we can assign in January."),
        ("Emily Carter", 300, "Everything is crystal clear on the CS side."),
        ("Sarah Chen", 300, "Thanks everyone for a strong Q4—let's make Q1 our cleanest launch yet!"),
    ]
)

_DURATION_SECONDS = (_SEGMENTS[-1].end_ms // 1000) + 6

MEETING = MeetingSeed(
    title="Quarterly Business Review",
    description=(
        "Q4 Quarterly Business Review covering ARR growth, retention, inbound pipeline, "
        "99.95% API reliability, Q1 OKRs, and production SQLite deployment safeguards."
    ),
    meeting_date=datetime(2026, 11, 20, 18, 0, tzinfo=timezone.utc),
    duration_seconds=_DURATION_SECONDS,
    participants=(SARAH_CHEN, RACHEL_BROOKS, EMILY_CARTER, MICHAEL_RIVERA, ALEX_MORGAN),
    segments=_SEGMENTS,
    summary=SummarySeed(
        overview=(
            "Q4 closed with 24% QoQ ARR growth, 96% gross retention, 31% inbound pipeline growth, and 99.95% "
            "API uptime. Leadership locked Q1 OKRs around January workspace parity, sub-15-day pilot cycles, "
            "and persistent SQLite volume deployment standards."
        ),
        notes=(
            "### Key Discussion Points\n"
            "- **Q4 Performance:** 18 new mid-market pilots (+24% QoQ ARR), 96% gross retention, 18% lower CAC, "
            "and 99.95% API uptime with zero Sev-1 incidents.\n"
            "- **Bottlenecks:** Calendar OAuth reviews stretched pilot cycles from 14 to 22 days; 20% of support "
            "tickets involved task assignment or transcript search.\n"
            "- **Deployment & Scope Risks:** Container deployments must mount a persistent SQLite volume and run "
            "Alembic before startup; sales deck must clarify current capabilities vs. roadmap.\n\n"
            "### Decisions Made\n"
            "- Prioritize self-serve transcript paste/upload to bring pilot cycles under 15 days.\n"
            "- Enforce `seed_history` idempotency and persistent volume runbooks across redeployments.\n"
            "- Onboard one QA automation contractor starting February 1 for Playwright regression coverage.\n\n"
            "### Next Steps\n"
            "- Publish deployment checklist, roll out 10-minute onboarding guide, update sales enablement deck, "
            "and circulate Q1 OKR tracker."
        ),
        source="seeded",
    ),
    action_items=(
        ActionItemSeed(
            description="Finalize Q4 ARR and mid-market pilot cohort performance spreadsheet.",
            assignee_name="Rachel Brooks",
            due_date=date(2026, 11, 19),
            is_completed=True,
            completed_at=datetime(2026, 11, 19, 20, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Publish persistent SQLite volume and Alembic migration deployment runbook checklist.",
            assignee_name="Alex Morgan",
            due_date=date(2026, 11, 23),
            is_completed=True,
            completed_at=datetime(2026, 11, 23, 17, 0, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Circulate finalized Q1 company OKR tracker across department leads.",
            assignee_name="Sarah Chen",
            due_date=date(2026, 11, 25),
            is_completed=True,
            completed_at=datetime(2026, 11, 25, 16, 40, tzinfo=timezone.utc),
        ),
        ActionItemSeed(
            description="Roll out ten-minute self-serve onboarding guide for Q1 pilot accounts.",
            assignee_name="Emily Carter",
            due_date=date(2026, 11, 27),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Add Current Capabilities vs. Upcoming Roadmap slide to Q1 sales enablement deck.",
            assignee_name="Michael Rivera",
            due_date=date(2026, 12, 2),
            is_completed=False,
        ),
        ActionItemSeed(
            description="Coordinate February Q1 mid-quarter pipeline audit across sales and marketing.",
            assignee_name=None,
            due_date=date(2027, 1, 15),
            is_completed=False,
        ),
    ),
    chapters=(
        ChapterSeed(
            title="Q4 Revenue, Retention & Reliability Results",
            description="24% QoQ ARR growth, 96% retention, 31% inbound lift, and 99.95% uptime.",
            start_ms=_SEGMENTS[0].start_ms,
            end_ms=_SEGMENTS[11].end_ms,
        ),
        ChapterSeed(
            title="Q1 Department OKRs & Success Metrics",
            description="January workspace parity, <15-day pilots, 10-minute onboarding, and case studies.",
            start_ms=_SEGMENTS[12].start_ms,
            end_ms=_SEGMENTS[16].end_ms,
        ),
        ChapterSeed(
            title="Infrastructure, Seed Safety & QA Hiring",
            description="Persistent SQLite volumes, seed_history idempotency, and February Playwright QA.",
            start_ms=_SEGMENTS[17].start_ms,
            end_ms=_SEGMENTS[27].end_ms,
        ),
        ChapterSeed(
            title="QBR Action Items & Sign-Off",
            description="Runbook, OKR tracker, onboarding guide, and sales deck assignments.",
            start_ms=_SEGMENTS[28].start_ms,
            end_ms=_SEGMENTS[-1].end_ms,
        ),
    ),
    key_topics=(
        TopicSeed("Q4 Growth & Retention", "24% QoQ ARR growth and 96% gross dollar retention.", 0),
        TopicSeed("Q1 Department OKRs", "Product parity, <15-day pilots, and onboarding velocity.", 1),
        TopicSeed("Persistent SQLite Deployment", "Volume mounting, Alembic startup order, and seed safety.", 2),
        TopicSeed("QA & Scope Alignment", "February Playwright contractor and transparent sales messaging.", 3),
    ),
)
