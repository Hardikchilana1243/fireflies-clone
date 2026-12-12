"""Extractive and rule-based summarizer grounded strictly in transcript content."""

import re
from collections import Counter
from dataclasses import dataclass

from app.intelligence._text import (
    build_speaker_token_set,
    extract_content_tokens,
    is_greeting_or_filler,
    split_sentences,
)
from app.intelligence.types import GeneratedActionItem, IntelligenceInput

_DECISION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(?:we\s+)?agreed(?:\s+to|\s+on|\s+that)?\b", re.IGNORECASE),
    re.compile(r"\b(?:we\s+)?decided(?:\s+to|\s+on|\s+that)?\b", re.IGNORECASE),
    re.compile(r"\b(?:is|are|was|were)\s+approved\b|\bapproved\b", re.IGNORECASE),
    re.compile(r"\b(?:confirmed|finalized|locked\s+in|settled\s+on|resolved\s+to)\b", re.IGNORECASE),
    re.compile(r"\bwe(?:'ll|\s+will)\s+go\s+with\b|\blet(?:'s|s)\s+go\s+with\b", re.IGNORECASE),
)

_NEGATED_DECISION_RE = re.compile(
    r"\b(?:not\s+decided|haven't\s+decided|hasn't\s+decided|no\s+decision|"
    r"not\s+agreed|didn't\s+agree|not\s+approved|undecided)\b",
    re.IGNORECASE,
)

_SIGNAL_BOOST_RE = re.compile(
    r"\b(?:agreed|decided|approved|confirmed|blocked|blocker|target|deadline|"
    r"milestone|launch|priority|requirement|architecture|budget|completed|finished|ready)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class SummaryResult:
    """Structured output of the deterministic summarizer."""

    overview: str
    notes: str
    discussion_points: tuple[str, ...]
    decisions: tuple[str, ...]


def _is_explicit_decision(sentence: str) -> bool:
    stripped = sentence.strip()
    if not stripped or stripped.endswith("?") or len(stripped.split()) < 4:
        return False
    if _NEGATED_DECISION_RE.search(stripped):
        return False
    return any(pattern.search(stripped) for pattern in _DECISION_PATTERNS)


def summarize_transcript(
    data: IntelligenceInput,
    *,
    action_items: tuple[GeneratedActionItem, ...] = (),
) -> SummaryResult:
    """Generate a concise overview and structured Markdown notes from transcript segments."""
    if not data.segments:
        return SummaryResult(
            overview=f"No transcript content was available for {data.title}.",
            notes="## Key Discussion Points\n- No transcript segments available.\n",
            discussion_points=(),
            decisions=(),
        )

    speaker_tokens = build_speaker_token_set([p.name for p in data.participants])
    all_tokens: list[str] = []
    candidates: list[tuple[int, str, str]] = []  # (order_idx, speaker_name, sentence)
    seen_sentences: set[str] = set()

    order_idx = 0
    for seg in data.segments:
        for sentence in split_sentences(seg.text):
            norm = sentence.casefold()
            if norm in seen_sentences:
                continue
            seen_sentences.add(norm)
            tokens = extract_content_tokens(sentence, excluded_tokens=speaker_tokens)
            all_tokens.extend(tokens)
            candidates.append((order_idx, seg.speaker_name, sentence))
            order_idx += 1

    term_freq = Counter(all_tokens)

    # Filter greetings/filler when substantive sentences exist
    substantive = [
        item for item in candidates if not is_greeting_or_filler(item[2])
    ]
    pool = substantive if substantive else candidates

    decisions_list: list[str] = []
    for _, _, sentence in pool:
        if _is_explicit_decision(sentence):
            decisions_list.append(sentence)
    decisions = tuple(decisions_list[:4])

    # Score candidate sentences by informative term coverage and signal cues
    scored: list[tuple[float, int, str]] = []
    for idx, _, sentence in pool:
        tokens = extract_content_tokens(sentence, excluded_tokens=speaker_tokens)
        if not tokens:
            score = 0.1
        else:
            tf_score = sum(term_freq[t] for t in set(tokens)) / (len(tokens) ** 0.4)
            word_count = len(sentence.split())
            length_bonus = 1.2 if 6 <= word_count <= 28 else 0.7
            signal_bonus = 1.35 if _SIGNAL_BOOST_RE.search(sentence) else 1.0
            question_penalty = 0.65 if sentence.endswith("?") else 1.0
            score = tf_score * length_bonus * signal_bonus * question_penalty
        scored.append((score, idx, sentence))

    target_points = min(len(scored), 5 if len(data.segments) >= 8 else 3)
    top_scored = sorted(scored, key=lambda item: (-item[0], item[1]))[:target_points]
    # Restore chronological order for readable narrative
    top_chronological = sorted(top_scored, key=lambda item: item[1])
    discussion_points = tuple(sentence for _, _, sentence in top_chronological)

    # Build grounded 1-2 sentence overview
    if discussion_points:
        lead_sentences = [s for _, _, s in top_scored[:2]]
        # Keep chronological order in overview
        lead_ordered = [s for s in discussion_points if s in lead_sentences]
        speaker_count = len({seg.speaker_name for seg in data.segments})
        prefix = (
            f"{data.title} covered {len(data.segments)} transcript segments "
            f"across {speaker_count} participant{'s' if speaker_count != 1 else ''}. "
        )
        overview = prefix + " ".join(lead_ordered[:2])
    else:
        overview = f"{data.title} recorded {len(data.segments)} transcript segments."

    # Build structured Markdown notes without fabricating decisions or tasks
    sections: list[str] = ["## Key Discussion Points"]
    for point in discussion_points:
        sections.append(f"- {point}")

    if decisions:
        sections.append("")
        sections.append("## Decisions Made")
        for decision in decisions:
            sections.append(f"- {decision}")

    if action_items:
        participant_name_by_id = {p.id: p.name for p in data.participants}
        sections.append("")
        sections.append("## Next Steps")
        for task in action_items:
            owner = (
                participant_name_by_id.get(task.assignee_participant_id)
                if task.assignee_participant_id is not None
                else None
            )
            owner_suffix = f" ({owner})" if owner else ""
            sections.append(f"- {task.description}{owner_suffix}")

    notes = "\n".join(sections).strip()
    return SummaryResult(
        overview=overview,
        notes=notes,
        discussion_points=discussion_points,
        decisions=decisions,
    )
