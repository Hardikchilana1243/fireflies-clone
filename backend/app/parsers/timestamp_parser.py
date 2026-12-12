"""Timestamp parsing helpers converting MM:SS and HH:MM:SS strings to integer milliseconds."""

import re

_TIMESTAMP_RE = re.compile(
    r"^(?:(?P<hours>\d+):)?(?P<minutes>\d{1,2}):(?P<seconds>\d{2})(?:\.(?P<fraction>\d+))?$"
)


class TimestampParseError(ValueError):
    """Raised when an explicitly supplied timestamp is malformed or out of range."""


def parse_timestamp_ms(raw: str) -> int:
    """Parse MM:SS(.fff) or HH:MM:SS(.fff) into non-negative integer milliseconds."""
    cleaned = raw.strip()
    if not cleaned:
        raise TimestampParseError("Timestamp must not be empty.")
    if cleaned.startswith("-"):
        raise TimestampParseError(f"Negative timestamps are not allowed: '{raw}'.")

    match = _TIMESTAMP_RE.match(cleaned)
    if match is None:
        raise TimestampParseError(f"Malformed timestamp: '{raw}'.")

    hours_str = match.group("hours")
    minutes = int(match.group("minutes"))
    seconds = int(match.group("seconds"))
    fraction_str = match.group("fraction")

    hours = int(hours_str) if hours_str is not None else 0
    if hours_str is not None and minutes >= 60:
        raise TimestampParseError(
            f"Minutes must be below 60 in HH:MM:SS timestamp: '{raw}'."
        )
    if seconds >= 60:
        raise TimestampParseError(f"Seconds must be below 60 in timestamp: '{raw}'.")

    frac_ms = 0
    if fraction_str is not None:
        padded = (fraction_str + "000")[:3]
        frac_ms = int(padded)

    return ((hours * 3600) + (minutes * 60) + seconds) * 1000 + frac_ms
