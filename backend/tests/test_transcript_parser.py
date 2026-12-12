"""Unit tests for timestamp and transcript parsing across supported formats and edge cases."""

import pytest

from app.parsers import (
    DEFAULT_SPEAKER_NAME,
    MAX_PARSED_SEGMENTS,
    MAX_TRANSCRIPT_CHARS,
    TimestampParseError,
    TranscriptLimitError,
    TranscriptParseError,
    deterministic_avatar_color,
    parse_timestamp_ms,
    parse_transcript,
)


@pytest.mark.parametrize(
    ("raw", "expected_ms"),
    [
        ("00:00", 0),
        ("00:05", 5_000),
        ("01:30", 90_000),
        ("01:02:30", 3_750_000),
        ("00:05.5", 5_500),
        ("00:05.250", 5_250),
        ("01:02:03.125", 3_723_125),
    ],
)
def test_parse_timestamp_ms_valid_formats(raw: str, expected_ms: int) -> None:
    assert parse_timestamp_ms(raw) == expected_ms


@pytest.mark.parametrize("bad_ts", ["", "-00:05", "00:60", "01:60:00", "abc", "1:2:3:4", "00:05."])
def test_parse_timestamp_ms_rejects_invalid_inputs(bad_ts: str) -> None:
    with pytest.raises(TimestampParseError):
        parse_timestamp_ms(bad_ts)


def test_parse_format_a_mm_ss_and_multiline_and_speaker_dedup() -> None:
    raw = (
        "\ufeff[00:00]  Alex Morgan : Good morning everyone.\r\n"
        "Let's review the database migrations.\r\n\r\n"
        "[00:05] Sarah Chen: Sounds great.\r\n"
        "[00:12] alex morgan: Please verify the PRs — résumé & café notes.\r\n"
    )
    parsed = parse_transcript(raw)

    assert parsed.timestamps_estimated is False
    assert [p.name for p in parsed.participants] == ["Alex Morgan", "Sarah Chen"]
    assert parsed.participants[0].avatar_color == deterministic_avatar_color("Alex Morgan")
    assert len(parsed.segments) == 3

    assert parsed.segments[0].start_ms == 0
    assert parsed.segments[0].end_ms == 5000
    assert "database migrations" in parsed.segments[0].text
    assert parsed.segments[1].start_ms == 5000
    assert parsed.segments[1].end_ms == 12000
    assert parsed.segments[2].speaker_name == "Alex Morgan"
    assert parsed.segments[2].start_ms == 12000
    assert parsed.segments[2].end_ms > 12000
    assert "résumé" in parsed.segments[2].text
    assert parsed.duration_seconds >= 13


def test_parse_format_b_hh_mm_ss_and_fractional() -> None:
    raw = (
        "[00:00:00] Alex: Welcome to the meeting.\n"
        "[01:02:30.500] Sarah: Here is the hour-long update.\n"
    )
    parsed = parse_transcript(raw)

    assert len(parsed.segments) == 2
    assert parsed.segments[0].start_ms == 0
    assert parsed.segments[0].end_ms == 3_750_500
    assert parsed.segments[1].start_ms == 3_750_500
    assert parsed.segments[1].end_ms > 3_750_500


def test_parse_overlapping_explicit_ranges() -> None:
    raw = (
        "[00:00 - 00:08] Alex: I think we should ship on Friday.\n"
        "[00:05 - 00:12] Sarah: Friday works for product too.\n"
    )
    parsed = parse_transcript(raw)

    assert len(parsed.segments) == 2
    assert (parsed.segments[0].start_ms, parsed.segments[0].end_ms) == (0, 8000)
    assert (parsed.segments[1].start_ms, parsed.segments[1].end_ms) == (5000, 12000)
    assert parsed.duration_seconds == 12


def test_parse_format_c_speaker_only_estimates_timestamps() -> None:
    raw = (
        "Alex: Good morning everyone.\n"
        "Sarah: I have completed the design review.\n"
        "Alex: Awesome, let's merge today.\n"
    )
    parsed = parse_transcript(raw)

    assert parsed.timestamps_estimated is True
    assert [p.name for p in parsed.participants] == ["Alex", "Sarah"]
    assert len(parsed.segments) == 3
    assert parsed.segments[0].start_ms == 0
    assert parsed.segments[0].end_ms < parsed.segments[1].start_ms
    assert parsed.segments[1].end_ms < parsed.segments[2].start_ms
    assert parsed.duration_seconds >= 1


def test_parse_format_d_plain_text_uses_unknown_speaker() -> None:
    raw = (
        "We discussed the product roadmap.\n"
        "The engineering team will complete the APIs.\n"
        "A follow-up meeting will happen next week.\n"
    )
    parsed = parse_transcript(raw)

    assert parsed.timestamps_estimated is True
    assert [p.name for p in parsed.participants] == [DEFAULT_SPEAKER_NAME]
    assert len(parsed.segments) == 3
    assert all(seg.speaker_name == DEFAULT_SPEAKER_NAME for seg in parsed.segments)


def test_parse_webvtt_cues() -> None:
    raw = (
        "WEBVTT\n\n"
        "00:00:00.000 --> 00:00:04.500\n"
        "<v Alex>Hello and welcome.</v>\n\n"
        "00:00:04.500 --> 00:00:09.000\n"
        "Sarah: Thanks for hosting.\n"
    )
    parsed = parse_transcript(raw)

    assert parsed.timestamps_estimated is False
    assert [p.name for p in parsed.participants] == ["Alex", "Sarah"]
    assert parsed.segments[0].text == "Hello and welcome."
    assert parsed.segments[1].end_ms == 9000
    assert parsed.duration_seconds == 9


@pytest.mark.parametrize(
    "bad_transcript",
    [
        "",
        "   \n\t  ",
        "[00:99] Alex: Invalid seconds.",
        "[-00:05] Alex: Negative timestamp.",
        "[00:20] Alex: Later line.\n[00:10] Sarah: Earlier line.",
        "[00:00] Alex: Timestamped line.\nSarah: Untimestamped line.",
        "[00:05] Alex:   ",
    ],
)
def test_parse_rejects_invalid_or_ambiguous_transcripts(bad_transcript: str) -> None:
    with pytest.raises(TranscriptParseError):
        parse_transcript(bad_transcript)


def test_parse_enforces_character_and_segment_limits() -> None:
    oversized_chars = "Alex: hello\n" * ((MAX_TRANSCRIPT_CHARS // 12) + 50)
    with pytest.raises(TranscriptLimitError):
        parse_transcript(oversized_chars)

    too_many_lines = "\n".join(f"Alex: Line {i}" for i in range(MAX_PARSED_SEGMENTS + 1))
    assert len(too_many_lines) <= MAX_TRANSCRIPT_CHARS
    with pytest.raises(TranscriptLimitError):
        parse_transcript(too_many_lines)
