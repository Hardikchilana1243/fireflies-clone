"""Pure, framework-independent parser for TXT and WebVTT transcripts."""

import hashlib
import math
import re
from dataclasses import dataclass

from app.parsers.timestamp_parser import TimestampParseError, parse_timestamp_ms

MAX_UPLOAD_FILE_BYTES = 2 * 1024 * 1024  # 2 MB
MAX_TRANSCRIPT_CHARS = 200_000
MAX_PARSED_SEGMENTS = 2_000

DEFAULT_SPEAKER_NAME = "Unknown Speaker"
ESTIMATED_WORDS_PER_SECOND = 2.5
ESTIMATED_BASE_MS = 1000
ESTIMATED_MIN_DURATION_MS = 2000
ESTIMATED_MAX_DURATION_MS = 30_000
ESTIMATED_TURN_GAP_MS = 500

AVATAR_COLOR_PALETTE: tuple[str, ...] = (
    "#6366f1",
    "#ec4899",
    "#10b981",
    "#f59e0b",
    "#3b82f6",
    "#8b5cf6",
    "#14b8a6",
    "#ef4444",
    "#0ea5e9",
    "#f97316",
)

_BRACKETED_PREFIX_RE = re.compile(r"^\[(?P<inner>[^\]]+)\]\s*(?P<rest>.*)$")
_UNBRACKETED_TS_RE = re.compile(
    r"^(?P<ts>-?\d+:\d+(?::\d+)*(?:\.\d+)?)\s+(?P<rest>.+)$"
)
_RANGE_SEPARATOR_RE = re.compile(r"\s*(?:-->|--|-)\s*")
_SPEAKER_COLON_RE = re.compile(r"^(?P<speaker>[^:\n]{1,150}):\s*(?P<text>.*)$")
_VTT_CUE_RE = re.compile(
    r"^(?P<start>\S+)\s+-->\s+(?P<end>\S+)(?:\s+.*)?$"
)
_VTT_VOICE_TAG_RE = re.compile(r"^<v(?:\.[^>\s]+)*\s+(?P<speaker>[^>]+)>(?P<rest>.*)$")


class TranscriptParseError(ValueError):
    """Raised when transcript content is empty, malformed, or ambiguous."""


class TranscriptLimitError(ValueError):
    """Raised when transcript characters or segment counts exceed configured limits."""


@dataclass(frozen=True)
class ParsedParticipant:
    """Deduplicated participant extracted from transcript speakers."""

    name: str
    avatar_color: str


@dataclass(frozen=True)
class ParsedSegment:
    """Validated transcript segment with integer millisecond timestamps."""

    speaker_name: str
    start_ms: int
    end_ms: int
    text: str


@dataclass(frozen=True)
class ParsedTranscript:
    """Complete structured output from parsing a transcript."""

    participants: tuple[ParsedParticipant, ...]
    segments: tuple[ParsedSegment, ...]
    duration_seconds: int
    timestamps_estimated: bool


@dataclass
class _DraftSegment:
    speaker_name: str
    start_ms: int | None
    end_ms: int | None
    lines: list[str]


def deterministic_avatar_color(speaker_name: str) -> str:
    """Return a deterministic hex color token for a normalized speaker name."""
    digest = hashlib.sha256(speaker_name.casefold().encode("utf-8")).digest()
    return AVATAR_COLOR_PALETTE[digest[0] % len(AVATAR_COLOR_PALETTE)]


def estimate_utterance_duration_ms(text: str) -> int:
    """Estimate speaking duration in milliseconds from word count (~2.5 words/sec)."""
    word_count = max(1, len(text.split()))
    estimated = round((word_count / ESTIMATED_WORDS_PER_SECOND) * 1000) + ESTIMATED_BASE_MS
    return max(ESTIMATED_MIN_DURATION_MS, min(ESTIMATED_MAX_DURATION_MS, estimated))


def _normalize_speaker_name(raw_name: str) -> str:
    cleaned = " ".join(raw_name.split())
    if not cleaned:
        return DEFAULT_SPEAKER_NAME
    if len(cleaned) > 150:
        raise TranscriptParseError("Extracted speaker name exceeds 150 characters.")
    return cleaned


def _looks_like_speaker_label(candidate: str) -> bool:
    """Distinguish 'Speaker: text' from prose sentences containing colons or URLs."""
    cleaned = " ".join(candidate.split())
    if not cleaned or len(cleaned) > 60:
        return False
    lowered = cleaned.casefold()
    if lowered in {"http", "https", "ftp", "mailto"}:
        return False
    if len(cleaned.split()) > 5:
        return False
    if any(ch in cleaned for ch in ".!?;"):
        # Allow honorifics like "Dr. Alex" while avoiding full prose sentences
        if not re.match(r"^(?:Dr|Mr|Mrs|Ms|Prof)\.\s+\S+", cleaned):
            return False
    return True


def _split_speaker_and_text(body: str, *, allow_long_speaker: bool) -> tuple[str | None, str]:
    match = _SPEAKER_COLON_RE.match(body)
    if match is None:
        return None, body.strip()

    raw_speaker = match.group("speaker").strip()
    text = match.group("text").strip()
    if raw_speaker.casefold() in {"http", "https", "ftp", "mailto"}:
        return None, body.strip()
    if not allow_long_speaker and not _looks_like_speaker_label(raw_speaker):
        return None, body.strip()
    return _normalize_speaker_name(raw_speaker), text


def _parse_timestamp_token_or_range(inner: str) -> tuple[int, int | None]:
    """Parse either a single timestamp or 'start - end' / 'start --> end' range."""
    parts = _RANGE_SEPARATOR_RE.split(inner.strip(), maxsplit=1)
    if len(parts) == 2 and parts[0] and parts[1]:
        start_ms = parse_timestamp_ms(parts[0])
        end_ms = parse_timestamp_ms(parts[1])
        if end_ms <= start_ms:
            raise TranscriptParseError(
                f"Timestamp range end must be after start: '{inner}'."
            )
        return start_ms, end_ms
    return parse_timestamp_ms(inner), None


def _looks_like_timestamp_attempt(inner: str) -> bool:
    stripped = inner.strip()
    if not stripped:
        return False
    return bool(re.search(r"[\d:]", stripped)) and (
        ":" in stripped or stripped.startswith("-") or "--" in stripped
    )


def _parse_webvtt_drafts(lines: list[str]) -> list[_DraftSegment]:
    drafts: list[_DraftSegment] = []
    idx = 1  # skip WEBVTT header line
    n = len(lines)

    while idx < n:
        line = lines[idx].strip()
        if not line or line.startswith("NOTE"):
            if line.startswith("NOTE"):
                while idx < n and lines[idx].strip():
                    idx += 1
            idx += 1
            continue

        cue_match = _VTT_CUE_RE.match(line)
        if cue_match is None:
            # Optional cue identifier line before timestamp line
            if idx + 1 < n and _VTT_CUE_RE.match(lines[idx + 1].strip()):
                idx += 1
                cue_match = _VTT_CUE_RE.match(lines[idx].strip())
            else:
                raise TranscriptParseError(f"Invalid WebVTT cue header: '{line}'.")

        assert cue_match is not None
        try:
            start_ms = parse_timestamp_ms(cue_match.group("start"))
            end_ms = parse_timestamp_ms(cue_match.group("end"))
        except TimestampParseError as exc:
            raise TranscriptParseError(str(exc)) from exc

        if end_ms <= start_ms:
            raise TranscriptParseError(
                f"WebVTT cue end timestamp must be after start: '{line}'."
            )

        idx += 1
        cue_lines: list[str] = []
        while idx < n and lines[idx].strip():
            cue_lines.append(lines[idx].strip())
            idx += 1

        if not cue_lines:
            continue

        raw_body = "\n".join(cue_lines)
        speaker_name = DEFAULT_SPEAKER_NAME
        voice_match = _VTT_VOICE_TAG_RE.match(raw_body)
        if voice_match is not None:
            speaker_name = _normalize_speaker_name(voice_match.group("speaker"))
            clean_text = voice_match.group("rest").replace("</v>", "").strip()
        else:
            extracted_speaker, clean_text = _split_speaker_and_text(
                raw_body, allow_long_speaker=False
            )
            if extracted_speaker is not None:
                speaker_name = extracted_speaker

        if clean_text:
            drafts.append(
                _DraftSegment(
                    speaker_name=speaker_name,
                    start_ms=start_ms,
                    end_ms=end_ms,
                    lines=[clean_text],
                )
            )

    return drafts


def _parse_txt_drafts(lines: list[str]) -> list[_DraftSegment]:
    drafts: list[_DraftSegment] = []
    saw_blank_after_segment = False

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            if drafts:
                saw_blank_after_segment = True
            continue

        # 1. Bracketed timestamp: [00:00] Alex: text  OR  [00:00 - 00:05] Alex: text
        bracket_match = _BRACKETED_PREFIX_RE.match(line)
        if bracket_match is not None:
            inner = bracket_match.group("inner").strip()
            rest = bracket_match.group("rest").strip()
            if _looks_like_timestamp_attempt(inner):
                try:
                    start_ms, end_ms = _parse_timestamp_token_or_range(inner)
                except TimestampParseError as exc:
                    raise TranscriptParseError(str(exc)) from exc
                speaker, utterance = _split_speaker_and_text(
                    rest, allow_long_speaker=True
                )
                drafts.append(
                    _DraftSegment(
                        speaker_name=speaker or DEFAULT_SPEAKER_NAME,
                        start_ms=start_ms,
                        end_ms=end_ms,
                        lines=[utterance] if utterance else [],
                    )
                )
                saw_blank_after_segment = False
                continue

        # 2. Unbracketed timestamp prefix: 00:05 Alex: text
        unbracketed_match = _UNBRACKETED_TS_RE.match(line)
        if unbracketed_match is not None:
            try:
                start_ms = parse_timestamp_ms(unbracketed_match.group("ts"))
            except TimestampParseError as exc:
                raise TranscriptParseError(str(exc)) from exc
            rest = unbracketed_match.group("rest").strip()
            speaker, utterance = _split_speaker_and_text(rest, allow_long_speaker=True)
            drafts.append(
                _DraftSegment(
                    speaker_name=speaker or DEFAULT_SPEAKER_NAME,
                    start_ms=start_ms,
                    end_ms=None,
                    lines=[utterance] if utterance else [],
                )
            )
            saw_blank_after_segment = False
            continue

        # 3. Speaker-only prefix: Alex: Good morning everyone.
        speaker, utterance = _split_speaker_and_text(line, allow_long_speaker=False)
        if speaker is not None:
            drafts.append(
                _DraftSegment(
                    speaker_name=speaker,
                    start_ms=None,
                    end_ms=None,
                    lines=[utterance] if utterance else [],
                )
            )
            saw_blank_after_segment = False
            continue

        # 4. Plain text line: multiline continuation if inside an active speaker/timestamped turn
        if drafts and (
            not saw_blank_after_segment
            and (drafts[-1].start_ms is not None or drafts[-1].speaker_name != DEFAULT_SPEAKER_NAME)
        ):
            drafts[-1].lines.append(line)
        elif drafts and drafts[-1].start_ms is not None and drafts[-1].lines == []:
            # Timestamped header line whose utterance began on the next line
            drafts[-1].lines.append(line)
            saw_blank_after_segment = False
        else:
            drafts.append(
                _DraftSegment(
                    speaker_name=DEFAULT_SPEAKER_NAME,
                    start_ms=None,
                    end_ms=None,
                    lines=[line],
                )
            )
            saw_blank_after_segment = False

    return drafts


def parse_transcript(raw_text: str) -> ParsedTranscript:
    """Parse raw TXT or WebVTT transcript content into structured speakers and segments."""
    if not isinstance(raw_text, str):
        raise TranscriptParseError("Transcript content must be text.")

    text = raw_text.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n")
    if len(text) > MAX_TRANSCRIPT_CHARS:
        raise TranscriptLimitError(
            f"Transcript exceeds maximum allowed length of {MAX_TRANSCRIPT_CHARS} characters."
        )
    if not text.strip():
        raise TranscriptParseError("Transcript text must not be empty.")

    lines = text.split("\n")
    first_non_empty = next((ln.strip() for ln in lines if ln.strip()), "")
    if first_non_empty == "WEBVTT" or first_non_empty.startswith("WEBVTT ") or first_non_empty.startswith("WEBVTT\t"):
        drafts = _parse_webvtt_drafts(lines)
    else:
        drafts = _parse_txt_drafts(lines)

    if not drafts:
        raise TranscriptParseError("No transcript segments could be parsed.")

    for draft in drafts:
        joined = "\n".join(part for part in draft.lines if part.strip()).strip()
        if not joined:
            raise TranscriptParseError(
                f"Segment for speaker '{draft.speaker_name}' has empty transcript text."
            )

    if len(drafts) > MAX_PARSED_SEGMENTS:
        raise TranscriptLimitError(
            f"Parsed transcript exceeds maximum allowed limit of {MAX_PARSED_SEGMENTS} segments."
        )

    has_timestamp = [d.start_ms is not None for d in drafts]
    if any(has_timestamp) and not all(has_timestamp):
        raise TranscriptParseError(
            "Mixed timestamped and untimestamped transcript entries are not allowed. "
            "Provide timestamps for all segments or omit timestamps for all segments."
        )

    timestamps_estimated = not all(has_timestamp)
    resolved_segments: list[ParsedSegment] = []

    if timestamps_estimated:
        cursor_ms = 0
        for draft in drafts:
            body = "\n".join(draft.lines).strip()
            duration_ms = estimate_utterance_duration_ms(body)
            start_ms = cursor_ms
            end_ms = start_ms + duration_ms
            resolved_segments.append(
                ParsedSegment(
                    speaker_name=draft.speaker_name,
                    start_ms=start_ms,
                    end_ms=end_ms,
                    text=body,
                )
            )
            cursor_ms = end_ms + ESTIMATED_TURN_GAP_MS
    else:
        all_explicit_ranges = all(d.end_ms is not None for d in drafts)
        if not all_explicit_ranges:
            # Start-only timestamps (or partial ranges): enforce chronological order
            for i in range(1, len(drafts)):
                prev_start = drafts[i - 1].start_ms
                curr_start = drafts[i].start_ms
                assert prev_start is not None and curr_start is not None
                if curr_start < prev_start:
                    raise TranscriptParseError(
                        f"Transcript timestamps move backward ({curr_start}ms < {prev_start}ms)."
                    )

        for idx, draft in enumerate(drafts):
            assert draft.start_ms is not None
            body = "\n".join(draft.lines).strip()
            start_ms = draft.start_ms
            if draft.end_ms is not None:
                end_ms = draft.end_ms
            elif idx + 1 < len(drafts) and drafts[idx + 1].start_ms is not None:
                next_start = drafts[idx + 1].start_ms
                assert next_start is not None
                if next_start > start_ms:
                    end_ms = next_start
                else:
                    end_ms = start_ms + estimate_utterance_duration_ms(body)
            else:
                end_ms = start_ms + estimate_utterance_duration_ms(body)

            if end_ms <= start_ms:
                raise TranscriptParseError(
                    f"Segment end_ms ({end_ms}) must be greater than start_ms ({start_ms})."
                )
            resolved_segments.append(
                ParsedSegment(
                    speaker_name=draft.speaker_name,
                    start_ms=start_ms,
                    end_ms=end_ms,
                    text=body,
                )
            )

        if all_explicit_ranges:
            resolved_segments.sort(key=lambda seg: seg.start_ms)

    # Extract deduplicated participants using case-insensitive matching while preserving first casing
    canonical_speakers: dict[str, str] = {}
    participants: list[ParsedParticipant] = []
    final_segments: list[ParsedSegment] = []

    for seg in resolved_segments:
        speaker_key = seg.speaker_name.casefold()
        if speaker_key not in canonical_speakers:
            canonical_speakers[speaker_key] = seg.speaker_name
            participants.append(
                ParsedParticipant(
                    name=seg.speaker_name,
                    avatar_color=deterministic_avatar_color(seg.speaker_name),
                )
            )
        final_segments.append(
            ParsedSegment(
                speaker_name=canonical_speakers[speaker_key],
                start_ms=seg.start_ms,
                end_ms=seg.end_ms,
                text=seg.text,
            )
        )

    max_end_ms = max(seg.end_ms for seg in final_segments)
    duration_seconds = math.ceil(max_end_ms / 1000)

    return ParsedTranscript(
        participants=tuple(participants),
        segments=tuple(final_segments),
        duration_seconds=duration_seconds,
        timestamps_estimated=timestamps_estimated,
    )
