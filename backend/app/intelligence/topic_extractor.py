"""Lightweight frequency- and phrase-based key topic extraction."""

from collections import Counter

from app.intelligence._text import (
    build_speaker_token_set,
    extract_content_tokens,
    format_topic_label,
)
from app.intelligence.types import GeneratedTopic, IntelligenceInput

_GENERIC_TOPIC_VERBS: frozenset[str] = frozenset(
    {
        "add", "added", "adding", "agree", "agreed", "align", "aligned",
        "ask", "asked", "check", "checked", "close", "closed", "confirm",
        "confirmed", "cover", "covered", "create", "created", "decide",
        "decided", "deliver", "discuss", "discussed", "draft", "ensure",
        "finish", "finished", "follow", "handle", "include", "join", "joined",
        "leave", "lock", "locked", "move", "moving", "note", "noted", "open",
        "plan", "prepare", "pull", "push", "ready", "review", "reviewed",
        "run", "running", "send", "share", "shared", "ship", "show", "start",
        "started", "stay", "support", "switch", "try", "update", "updated",
        "verify", "wait", "wrap",
    }
)


def extract_key_topics(data: IntelligenceInput) -> tuple[GeneratedTopic, ...]:
    """Extract deterministic, deduplicated key topics grounded in transcript content."""
    if not data.segments:
        return ()

    speaker_tokens = build_speaker_token_set([p.name for p in data.participants])
    excluded = speaker_tokens | _GENERIC_TOPIC_VERBS

    unigram_counts: Counter[str] = Counter()
    bigram_counts: Counter[str] = Counter()
    segment_hits: dict[str, int] = {}

    total_tokens = 0
    for seg in data.segments:
        tokens = extract_content_tokens(seg.text, excluded_tokens=excluded)
        total_tokens += len(tokens)
        if not tokens:
            continue

        seen_in_seg: set[str] = set()
        for tok in tokens:
            unigram_counts[tok] += 1
            if tok not in seen_in_seg:
                segment_hits[tok] = segment_hits.get(tok, 0) + 1
                seen_in_seg.add(tok)

        for i in range(len(tokens) - 1):
            w1, w2 = tokens[i], tokens[i + 1]
            if w1 == w2:
                continue
            bigram = f"{w1} {w2}"
            bigram_counts[bigram] += 1
            if bigram not in seen_in_seg:
                segment_hits[bigram] = segment_hits.get(bigram, 0) + 1
                seen_in_seg.add(bigram)

    if total_tokens == 0:
        return ()

    # Scale topic budget naturally to transcript size
    if len(data.segments) <= 3 or total_tokens < 35:
        max_topics = 2
    elif len(data.segments) <= 10:
        max_topics = 4
    else:
        max_topics = 6

    candidates: list[tuple[float, str]] = []
    for phrase, count in bigram_counts.items():
        if count >= 2 or len(data.segments) <= 6:
            candidates.append((count * 2.5 + segment_hits.get(phrase, 1) * 0.5, phrase))

    for word, count in unigram_counts.items():
        if len(word) >= 3 and (count >= 2 or len(data.segments) <= 4):
            candidates.append((count * 1.0 + segment_hits.get(word, 1) * 0.3, word))

    if not candidates:
        for word, count in unigram_counts.most_common(max_topics):
            candidates.append((float(count), word))

    candidates.sort(key=lambda item: (-item[0], item[1]))

    selected: list[GeneratedTopic] = []
    covered_words: set[str] = set()
    seen_labels: set[str] = set()

    for _, raw_phrase in candidates:
        if len(selected) >= max_topics:
            break
        words = raw_phrase.split()
        # Skip single words already represented by a higher-ranked bigram
        if len(words) == 1 and words[0] in covered_words:
            continue
        label = format_topic_label(raw_phrase)[:120]
        if label.casefold() in seen_labels:
            continue

        seen_labels.add(label.casefold())
        covered_words.update(words)
        mentions = segment_hits.get(raw_phrase, 1)
        selected.append(
            GeneratedTopic(
                name=label,
                description=f"Referenced across {mentions} transcript segment{'s' if mentions != 1 else ''}.",
                position=len(selected),
            )
        )

    return tuple(selected)
