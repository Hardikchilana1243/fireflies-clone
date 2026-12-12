"""Chronological timestamped chapter segmentation based on lexical shifts."""

from collections import Counter

from app.intelligence._text import (
    build_speaker_token_set,
    extract_content_tokens,
    format_topic_label,
    is_greeting_or_filler,
    split_sentences,
)
from app.intelligence.types import GeneratedChapter, IntelligenceInput


def _jaccard_similarity(left: set[str], right: set[str]) -> float:
    if not left or not right:
        return 0.0
    union = left | right
    return len(left & right) / len(union)


def _chapter_title_for_slice(
    texts: list[str],
    *,
    excluded_tokens: set[str],
    fallback_index: int,
) -> str:
    bigrams: Counter[str] = Counter()
    unigrams: Counter[str] = Counter()

    for text in texts:
        tokens = extract_content_tokens(text, excluded_tokens=excluded_tokens)
        unigrams.update(tokens)
        for i in range(len(tokens) - 1):
            if tokens[i] != tokens[i + 1]:
                bigrams[f"{tokens[i]} {tokens[i + 1]}"] += 1

    if bigrams:
        top_bigram, top_count = bigrams.most_common(1)[0]
        if top_count >= 2 or not unigrams:
            return format_topic_label(top_bigram)[:255]
        # Combine top bigram with next distinct keyword if helpful
        top_words = [w for w, _ in unigrams.most_common(4) if w not in top_bigram.split()]
        if top_words:
            return f"{format_topic_label(top_bigram)} & {format_topic_label(top_words[0])}"[:255]
        return format_topic_label(top_bigram)[:255]

    top_uni = [format_topic_label(w) for w, _ in unigrams.most_common(2)]
    if top_uni:
        return " & ".join(top_uni)[:255]
    return f"Section {fallback_index}"


def _chapter_description_for_slice(texts: list[str]) -> str:
    sentences: list[str] = []
    for text in texts:
        for s in split_sentences(text):
            if not is_greeting_or_filler(s):
                sentences.append(s)
    if not sentences:
        for text in texts:
            sentences.extend(split_sentences(text))
    if not sentences:
        return "Transcript discussion section."
    selected = sentences[:2]
    return " ".join(selected)


def generate_chapters(data: IntelligenceInput) -> tuple[GeneratedChapter, ...]:
    """Segment transcript chronologically into timestamped chapters."""
    segs = data.segments
    n = len(segs)
    if n == 0:
        return ()

    if n <= 2:
        target_chapters = 1
    elif n <= 5:
        target_chapters = 2 if n >= 4 else 1
    elif n <= 12:
        target_chapters = 3
    elif n <= 24:
        target_chapters = 4
    else:
        target_chapters = 5

    speaker_tokens = build_speaker_token_set([p.name for p in data.participants])
    seg_token_sets = [
        set(extract_content_tokens(seg.text, excluded_tokens=speaker_tokens))
        for seg in segs
    ]

    if target_chapters == 1:
        split_indices = [0, n]
    else:
        # Score potential boundaries by lowest lexical overlap across adjacent windows
        min_span = max(2, n // (target_chapters * 2))
        window = min(3, max(1, min_span))

        boundary_scores: list[tuple[float, int]] = []
        for idx in range(min_span, n - min_span + 1):
            left_words = set().union(*seg_token_sets[max(0, idx - window) : idx])
            right_words = set().union(*seg_token_sets[idx : min(n, idx + window)])
            sim = _jaccard_similarity(left_words, right_words)
            boundary_scores.append((sim, idx))

        chosen: list[int] = []
        for _, candidate_idx in sorted(boundary_scores, key=lambda item: (item[0], item[1])):
            if len(chosen) >= target_chapters - 1:
                break
            if all(abs(candidate_idx - existing) >= min_span for existing in chosen):
                chosen.append(candidate_idx)

        # Fallback to balanced spacing if lexical boundaries couldn't fill target count
        if len(chosen) < target_chapters - 1:
            chosen = [
                round(i * n / target_chapters) for i in range(1, target_chapters)
            ]

        chosen = sorted(set(idx for idx in chosen if 0 < idx < n))
        split_indices = [0, *chosen, n]

    chapters: list[GeneratedChapter] = []
    for chap_idx in range(len(split_indices) - 1):
        start_i = split_indices[chap_idx]
        end_i = split_indices[chap_idx + 1]
        slice_segs = segs[start_i:end_i]
        texts = [s.text for s in slice_segs]

        chapters.append(
            GeneratedChapter(
                title=_chapter_title_for_slice(
                    texts,
                    excluded_tokens=speaker_tokens,
                    fallback_index=chap_idx + 1,
                ),
                description=_chapter_description_for_slice(texts),
                start_ms=slice_segs[0].start_ms,
                end_ms=slice_segs[-1].end_ms,
            )
        )

    return tuple(chapters)
