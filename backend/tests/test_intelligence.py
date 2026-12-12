"""Unit tests for the framework-independent deterministic meeting intelligence engine."""

from datetime import date, datetime, timezone

from app.intelligence import (
    IntelligenceInput,
    IntelligenceParticipant,
    IntelligenceSegment,
    generate_meeting_intelligence,
)


def _sample_input() -> IntelligenceInput:
    participants = (
        IntelligenceParticipant(id=1, name="Alex Morgan"),
        IntelligenceParticipant(id=2, name="Sarah Chen"),
        IntelligenceParticipant(id=3, name="James Wilson"),
    )
    segments = (
        IntelligenceSegment(1, "Alex Morgan", 0, 5000, "Good morning everyone."),
        IntelligenceSegment(
            2,
            "Sarah Chen",
            5000,
            14000,
            "We need to stabilize database performance and API testing before launch.",
        ),
        IntelligenceSegment(
            3,
            "James Wilson",
            14000,
            23000,
            "I already completed the SQLite migration yesterday. I will complete the API testing by Friday.",
        ),
        IntelligenceSegment(
            2,
            "Sarah Chen",
            23000,
            32000,
            "We agreed to keep SQLite as the single database engine for deployment.",
        ),
        IntelligenceSegment(
            1,
            "Alex Morgan",
            32000,
            42000,
            "Sarah will update the dashboard next week. I won't rewrite the parser unless needed.",
        ),
        IntelligenceSegment(
            3,
            "James Wilson",
            42000,
            50000,
            "If we had extra time, we might add dark mode. We need to schedule a follow-up meeting tomorrow.",
        ),
        IntelligenceSegment(
            2,
            "Sarah Chen",
            50000,
            56000,
            "Will James review the deployment checklist?",
        ),
    )
    return IntelligenceInput(
        title="Backend & Dashboard Sync",
        meeting_date=datetime(2026, 12, 14, 15, 0, tzinfo=timezone.utc),  # Monday
        duration_seconds=56,
        participants=participants,
        segments=segments,
    )


def test_intelligence_generation_is_deterministic() -> None:
    data = _sample_input()
    first = generate_meeting_intelligence(data)
    second = generate_meeting_intelligence(data)
    assert first == second


def test_summary_extracts_decisions_and_avoids_greetings() -> None:
    result = generate_meeting_intelligence(_sample_input())

    assert "Backend & Dashboard Sync" in result.overview
    assert "## Key Discussion Points" in result.notes
    assert "## Decisions Made" in result.notes
    assert any("agreed to keep SQLite" in d for d in result.decisions)
    assert all(point != "Good morning everyone." for point in result.discussion_points)


def test_summary_does_not_invent_decisions_when_absent() -> None:
    data = IntelligenceInput(
        title="Casual Check-In",
        meeting_date=datetime(2026, 12, 14, 15, 0, tzinfo=timezone.utc),
        duration_seconds=12,
        participants=(IntelligenceParticipant(1, "Alex"),),
        segments=(
            IntelligenceSegment(1, "Alex", 0, 6000, "We looked at customer onboarding metrics."),
            IntelligenceSegment(1, "Alex", 6000, 12000, "Everything is running smoothly this week."),
        ),
    )
    result = generate_meeting_intelligence(data)

    assert result.decisions == ()
    assert "## Decisions Made" not in result.notes


def test_single_word_agreed_is_not_promoted_to_decision_bullet() -> None:
    data = IntelligenceInput(
        title="Short Acknowledgement Check",
        meeting_date=datetime(2026, 12, 14, 15, 0, tzinfo=timezone.utc),
        duration_seconds=20,
        participants=(IntelligenceParticipant(1, "Alex"), IntelligenceParticipant(2, "Sarah")),
        segments=(
            IntelligenceSegment(1, "Alex", 0, 10000, "We investigated SQLite timeout defaults."),
            IntelligenceSegment(2, "Sarah", 10000, 20000, "Agreed."),
        ),
    )
    result = generate_meeting_intelligence(data)
    assert result.decisions == ()
    assert "## Decisions Made" not in result.notes


def test_action_item_extraction_rules_and_safeguards() -> None:
    result = generate_meeting_intelligence(_sample_input())
    descriptions = [t.description for t in result.action_items]

    # Extracted commitments
    james_task = next(
        t for t in result.action_items if "complete the api testing" in t.description.lower()
    )
    assert james_task.assignee_participant_id == 3
    assert james_task.due_date == date(2026, 12, 18)  # Friday after Monday Dec 14

    sarah_task = next(t for t in result.action_items if "dashboard" in t.description.lower())
    assert sarah_task.assignee_participant_id == 2
    assert sarah_task.due_date is None  # "next week" is ambiguous -> kept in text, due_date=None
    assert "next week" in sarah_task.description.lower()

    team_task = next(t for t in result.action_items if "follow-up meeting" in t.description.lower())
    assert team_task.assignee_participant_id is None
    assert team_task.due_date == date(2026, 12, 15)  # tomorrow

    # Excluded non-commitments
    joined = " | ".join(descriptions).lower()
    assert "sqlite migration" not in joined  # completed historical work
    assert "rewrite the parser" not in joined  # negated statement
    assert "dark mode" not in joined  # hypothetical
    assert "deployment checklist" not in joined  # question


def test_ambiguous_first_name_and_duplicate_tasks() -> None:
    data = IntelligenceInput(
        title="Ambiguous Name Test",
        meeting_date=datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc),
        duration_seconds=20,
        participants=(
            IntelligenceParticipant(1, "Alex Morgan"),
            IntelligenceParticipant(2, "Alex Kim"),
        ),
        segments=(
            IntelligenceSegment(1, "Alex Morgan", 0, 7000, "Alex will send the release notes."),
            IntelligenceSegment(2, "Alex Kim", 7000, 14000, "I will update the README."),
            IntelligenceSegment(2, "Alex Kim", 14000, 20000, "I'll update the README."),
        ),
    )
    result = generate_meeting_intelligence(data)

    release_task = next(t for t in result.action_items if "release notes" in t.description.lower())
    assert release_task.assignee_participant_id is None  # ambiguous "Alex"

    readme_tasks = [t for t in result.action_items if "readme" in t.description.lower()]
    assert len(readme_tasks) == 1  # deduplicated
    assert readme_tasks[0].assignee_participant_id == 2


def test_topics_and_chapters_grounding_and_short_transcripts() -> None:
    result = generate_meeting_intelligence(_sample_input())
    assert 1 <= len(result.key_topics) <= 6
    assert [t.position for t in result.key_topics] == list(range(len(result.key_topics)))
    topic_names_lower = {t.name.lower() for t in result.key_topics}
    assert len(topic_names_lower) == len(result.key_topics)
    assert "alex" not in topic_names_lower and "sarah" not in topic_names_lower

    assert 1 <= len(result.chapters) <= 5
    max_ms = _sample_input().duration_seconds * 1000
    prev_start = -1
    for ch in result.chapters:
        assert 0 <= ch.start_ms < ch.end_ms <= max_ms
        assert ch.start_ms >= prev_start
        assert ch.title.strip() and ch.description.strip()
        prev_start = ch.start_ms

    # Very short 1-segment transcript produces minimal grounded artifacts without filler
    short_data = IntelligenceInput(
        title="Quick Ping",
        meeting_date=datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc),
        duration_seconds=5,
        participants=(IntelligenceParticipant(1, "Alex"),),
        segments=(IntelligenceSegment(1, "Alex", 0, 4200, "Database backup finished."),),
    )
    short_res = generate_meeting_intelligence(short_data)
    assert len(short_res.chapters) == 1
    assert short_res.chapters[0].start_ms == 0
    assert short_res.chapters[0].end_ms == 4200
    assert len(short_res.key_topics) <= 2
    assert short_res.action_items == ()


def test_empty_transcript_handled_gracefully() -> None:
    empty_data = IntelligenceInput(
        title="Empty",
        meeting_date=datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc),
        duration_seconds=0,
        participants=(),
        segments=(),
    )
    res = generate_meeting_intelligence(empty_data)
    assert res.action_items == ()
    assert res.key_topics == ()
    assert res.chapters == ()
    assert "No transcript content" in res.overview


def test_fixed_meeting_date_relative_deadline_extraction_regression() -> None:
    """Verify deadlines resolve deterministically relative to meeting_date, not system clock."""
    fixed_meeting_date = datetime(2025, 3, 10, 14, 0, tzinfo=timezone.utc)  # Monday
    data = IntelligenceInput(
        title="Fixed Date Deadline Regression",
        meeting_date=fixed_meeting_date,
        duration_seconds=30,
        participants=(
            IntelligenceParticipant(id=1, name="Alex"),
            IntelligenceParticipant(id=2, name="Sarah"),
        ),
        segments=(
            IntelligenceSegment(1, "Alex", 0, 6000, "I will send the summary today."),
            IntelligenceSegment(2, "Sarah", 6000, 12000, "I will review the PR tomorrow."),
            IntelligenceSegment(1, "Alex", 12000, 18000, "Sarah will deploy staging by Friday."),
            IntelligenceSegment(2, "Sarah", 18000, 24000, "I will file the audit report by 2025-03-20."),
            IntelligenceSegment(1, "Alex", 24000, 30000, "We need to revisit pricing next week."),
        ),
    )

    result = generate_meeting_intelligence(data)
    tasks = {t.description: t for t in result.action_items}

    assert tasks["Send the summary today."].due_date == date(2025, 3, 10)
    assert tasks["Review the PR tomorrow."].due_date == date(2025, 3, 11)
    assert tasks["Deploy staging by Friday."].due_date == date(2025, 3, 14)
    assert tasks["File the audit report by 2025-03-20."].due_date == date(2025, 3, 20)
    assert tasks["Revisit pricing next week."].due_date is None
