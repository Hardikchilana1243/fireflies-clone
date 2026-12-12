"""Rule-based action item extraction grounded strictly in transcript commitments."""

import re
from datetime import date, datetime, timedelta

from app.intelligence._text import split_sentences
from app.intelligence.types import (
    GeneratedActionItem,
    IntelligenceInput,
    IntelligenceParticipant,
)

_NEGATION_RE = re.compile(
    r"\b(?:don't|do\s+not|won't|will\s+not|cannot|can't|shouldn't|should\s+not|"
    r"needn't|not\s+going\s+to|no\s+need\s+to|decided\s+not\s+to|never)\b",
    re.IGNORECASE,
)

_HYPOTHETICAL_RE = re.compile(
    r"^(?:if\b|what\s+if\b|unless\b|suppose\b|assuming\b)|"
    r"\b(?:might|maybe|perhaps|possibly|could\s+potentially|would\s+be\s+nice)\b",
    re.IGNORECASE,
)

_HISTORICAL_RE = re.compile(
    r"\b(?:already\s+(?:completed|finished|updated|sent|shared|done|deployed|fixed|merged)|"
    r"yesterday|last\s+week|has\s+been\s+(?:completed|finished|deployed)|was\s+(?:completed|finished))\b",
    re.IGNORECASE,
)

_FIRST_PERSON_RE = re.compile(
    r"^(?:.*?\b)?(?:I\s+will|I'll|I\s+am\s+going\s+to|I'm\s+going\s+to|"
    r"I\s+need\s+to|I\s+have\s+to|I\s+must|I\s+plan\s+to)\s+(?P<task>.+)$",
    re.IGNORECASE,
)

_COLLECTIVE_RE = re.compile(
    r"^(?:.*?\b)?(?:We\s+need\s+to|We\s+will|We'll|We\s+have\s+to|We\s+must|"
    r"We\s+should|The\s+team\s+needs\s+to|The\s+team\s+will|"
    r"Action\s+item\s*:|TODO\s*:)\s*(?P<task>.+)$",
    re.IGNORECASE,
)

_ISO_DATE_RE = re.compile(r"\b(\d{4}-\d{2}-\d{2})\b")
_MONTH_DAY_RE = re.compile(
    r"\b(?:by|on|before)\s+"
    r"(January|February|March|April|May|June|July|August|September|October|November|December|"
    r"Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+"
    r"(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b",
    re.IGNORECASE,
)
_WEEKDAY_RE = re.compile(
    r"\bby\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b",
    re.IGNORECASE,
)
_TOMORROW_RE = re.compile(r"\b(?:by\s+)?tomorrow\b", re.IGNORECASE)
_TODAY_RE = re.compile(r"\b(?:by\s+)?today\b", re.IGNORECASE)

_MONTHS: dict[str, int] = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}

_WEEKDAYS: dict[str, int] = {
    "monday": 0,
    "tuesday": 1,
    "wednesday": 2,
    "thursday": 3,
    "friday": 4,
    "saturday": 5,
    "sunday": 6,
}


def _build_participant_lookup(
    participants: tuple[IntelligenceParticipant, ...],
) -> tuple[dict[str, int], set[str]]:
    """Map unique full names and unambiguous first names to participant IDs."""
    full_map: dict[str, int] = {}
    first_counts: dict[str, list[int]] = {}

    for p in participants:
        full_key = " ".join(p.name.split()).casefold()
        if full_key:
            full_map[full_key] = p.id
            first = full_key.split()[0]
            first_counts.setdefault(first, []).append(p.id)

    lookup = dict(full_map)
    ambiguous: set[str] = set()
    for first, ids in first_counts.items():
        if len(ids) == 1 and first not in lookup:
            lookup[first] = ids[0]
        elif len(ids) > 1:
            ambiguous.add(first)
    return lookup, ambiguous


def _extract_unambiguous_due_date(sentence: str, meeting_date: datetime) -> date | None:
    """Resolve only clear, unambiguous deadlines relative to meeting_date."""
    base_date = meeting_date.date()

    iso_match = _ISO_DATE_RE.search(sentence)
    if iso_match is not None:
        try:
            return date.fromisoformat(iso_match.group(1))
        except ValueError:
            return None

    md_match = _MONTH_DAY_RE.search(sentence)
    if md_match is not None:
        month = _MONTHS.get(md_match.group(1).lower())
        day = int(md_match.group(2))
        year = int(md_match.group(3)) if md_match.group(3) else base_date.year
        if month is not None:
            try:
                candidate = date(year, month, day)
                if md_match.group(3) is None and candidate < base_date:
                    candidate = date(year + 1, month, day)
                return candidate
            except ValueError:
                return None

    if _TOMORROW_RE.search(sentence):
        return base_date + timedelta(days=1)

    if _TODAY_RE.search(sentence):
        return base_date

    # Skip "next Monday" (ambiguous across weeks); resolve direct "by Friday"
    if "next " not in sentence.lower() and "last " not in sentence.lower():
        wd_match = _WEEKDAY_RE.search(sentence)
        if wd_match is not None:
            target_wd = _WEEKDAYS[wd_match.group(1).lower()]
            days_ahead = (target_wd - base_date.weekday()) % 7
            if days_ahead == 0:
                days_ahead = 7
            return base_date + timedelta(days=days_ahead)

    return None


def _clean_task_description(raw_task: str) -> str:
    cleaned = " ".join(raw_task.strip().split())
    cleaned = re.sub(r"^(?:also\s+|then\s+)", "", cleaned, flags=re.IGNORECASE)
    if not cleaned:
        return ""
    return cleaned[0].upper() + cleaned[1:]


def extract_action_items(data: IntelligenceInput) -> tuple[GeneratedActionItem, ...]:
    """Extract deduplicated, incomplete action items from transcript commitments."""
    if not data.segments:
        return ()

    participant_lookup, ambiguous_first_names = _build_participant_lookup(data.participants)
    # Sort longest names first so full names match before first names
    candidate_names = sorted(
        set(participant_lookup.keys()) | ambiguous_first_names,
        key=len,
        reverse=True,
    )
    named_pattern = (
        re.compile(
            r"\b(?P<name>"
            + "|".join(re.escape(n) for n in candidate_names)
            + r")\s+(?:will|'ll|needs\s+to|need\s+to|has\s+to|must|is\s+going\s+to|agreed\s+to)\s+(?P<task>.+)$",
            re.IGNORECASE,
        )
        if candidate_names
        else None
    )

    items: list[GeneratedActionItem] = []
    seen_keys: set[tuple[int | None, str]] = set()

    for seg in data.segments:
        for sentence in split_sentences(seg.text):
            if sentence.endswith("?"):
                continue
            if _NEGATION_RE.search(sentence):
                continue
            if _HYPOTHETICAL_RE.search(sentence):
                continue
            if _HISTORICAL_RE.search(sentence):
                continue

            assignee_id: int | None = None
            raw_task: str | None = None

            # 1. Explicit named participant commitment
            if named_pattern is not None:
                named_match = named_pattern.search(sentence)
                if named_match is not None:
                    matched_name = " ".join(named_match.group("name").split()).casefold()
                    assignee_id = participant_lookup.get(matched_name)  # None if ambiguous
                    raw_task = named_match.group("task")

            # 2. First-person commitment -> speaking participant
            if raw_task is None:
                fp_match = _FIRST_PERSON_RE.match(sentence)
                if fp_match is not None:
                    assignee_id = seg.participant_id
                    raw_task = fp_match.group("task")

            # 3. Collective / unassigned commitment
            if raw_task is None:
                col_match = _COLLECTIVE_RE.match(sentence)
                if col_match is not None:
                    assignee_id = None
                    raw_task = col_match.group("task")

            if raw_task is None:
                continue

            description = _clean_task_description(raw_task)
            if len(description.split()) < 2:
                continue

            dedup_norm = re.sub(r"[^a-z0-9\s]", "", description.lower()).strip()
            dedup_key = (assignee_id, dedup_norm)
            if dedup_key in seen_keys:
                continue
            seen_keys.add(dedup_key)

            due_date = _extract_unambiguous_due_date(sentence, data.meeting_date)
            items.append(
                GeneratedActionItem(
                    description=description,
                    assignee_participant_id=assignee_id,
                    due_date=due_date,
                )
            )

    return tuple(items)
