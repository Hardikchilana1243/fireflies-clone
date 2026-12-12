"""Framework-independent transcript and timestamp parsing package."""

from app.parsers.timestamp_parser import TimestampParseError, parse_timestamp_ms
from app.parsers.transcript_parser import (
    DEFAULT_SPEAKER_NAME,
    MAX_PARSED_SEGMENTS,
    MAX_TRANSCRIPT_CHARS,
    MAX_UPLOAD_FILE_BYTES,
    ParsedParticipant,
    ParsedSegment,
    ParsedTranscript,
    TranscriptLimitError,
    TranscriptParseError,
    deterministic_avatar_color,
    estimate_utterance_duration_ms,
    parse_transcript,
)

__all__ = [
    "DEFAULT_SPEAKER_NAME",
    "MAX_PARSED_SEGMENTS",
    "MAX_TRANSCRIPT_CHARS",
    "MAX_UPLOAD_FILE_BYTES",
    "ParsedParticipant",
    "ParsedSegment",
    "ParsedTranscript",
    "TimestampParseError",
    "TranscriptLimitError",
    "TranscriptParseError",
    "deterministic_avatar_color",
    "estimate_utterance_duration_ms",
    "parse_timestamp_ms",
    "parse_transcript",
]
