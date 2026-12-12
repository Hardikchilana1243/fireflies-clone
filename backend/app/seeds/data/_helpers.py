"""Helper utilities for constructing realistic deterministic transcript timelines."""

from app.seeds.types import SegmentSeed


def build_segments(
    turns: list[tuple[str, int, str]],
    *,
    initial_offset_ms: int = 1200,
) -> tuple[SegmentSeed, ...]:
    """Convert (speaker, gap_ms, text) turns into millisecond-timed SegmentSeed items.

    Utterance duration scales naturally with word count (~360ms/word + 900ms base)
    so transcript coverage remains consistent with speaking length.
    """
    segments: list[SegmentSeed] = []
    cursor_ms = initial_offset_ms

    for speaker_name, gap_ms, text in turns:
        word_count = len(text.split())
        duration_ms = max(2600, min(14500, word_count * 360 + 900))
        start_ms = max(0, cursor_ms + gap_ms)
        end_ms = start_ms + duration_ms
        segments.append(
            SegmentSeed(
                speaker_name=speaker_name,
                start_ms=start_ms,
                end_ms=end_ms,
                text=text,
            )
        )
        cursor_ms = end_ms

    return tuple(segments)
