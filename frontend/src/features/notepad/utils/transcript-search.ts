import type { TranscriptSegment } from "@/lib/api";

export interface TextMatchRange {
  start: number;
  end: number;
}

export interface TranscriptSearchMatch {
  segment: TranscriptSegment;
  ranges: TextMatchRange[];
  matchIndex: number;
}

export interface TranscriptSearchResult {
  rawQuery: string;
  normalizedQuery: string;
  isActiveQuery: boolean;
  matches: TranscriptSearchMatch[];
  matchingTurnCount: number;
  totalOccurrenceCount: number;
}

/** Trim outer whitespace while preserving internal spacing for literal phrase search. */
export function normalizeTranscriptSearchQuery(rawQuery: string): string {
  return rawQuery.trim();
}

/**
 * Find all non-overlapping literal case-insensitive occurrences of `normalizedQuery` in `text`.
 * Avoids RegExp construction so regex-special characters (`.`, `?`, `(`, `)`, `[`, `+`, `*`, etc.)
 * and punctuation always match literally.
 */
export function findTextMatchRanges(
  text: string,
  normalizedQuery: string
): TextMatchRange[] {
  if (!normalizedQuery || !text) {
    return [];
  }

  const lowerNeedle = normalizedQuery.toLowerCase();
  const lowerHaystack = text.toLowerCase();
  const needleLen = lowerNeedle.length;
  if (needleLen === 0) {
    return [];
  }

  // Guard against Unicode case-folding length shifts where lowerHaystack.length !== text.length
  if (lowerHaystack.length === text.length) {
    const ranges: TextMatchRange[] = [];
    let cursor = 0;
    while (cursor <= lowerHaystack.length - needleLen) {
      const foundAt = lowerHaystack.indexOf(lowerNeedle, cursor);
      if (foundAt === -1) break;
      ranges.push({ start: foundAt, end: foundAt + needleLen });
      cursor = foundAt + needleLen;
    }
    return ranges;
  }

  // Exact index map from folded UTF-16 code units back to original `text` indices
  const indexMap: number[] = [];
  let foldedText = "";
  for (let i = 0; i < text.length; i += 1) {
    const folded = text[i].toLowerCase();
    for (let j = 0; j < folded.length; j += 1) {
      indexMap.push(i);
    }
    foldedText += folded;
  }

  const ranges: TextMatchRange[] = [];
  let cursor = 0;
  while (cursor <= foldedText.length - needleLen) {
    const foundAt = foldedText.indexOf(lowerNeedle, cursor);
    if (foundAt === -1) break;
    const origStart = indexMap[foundAt] ?? 0;
    const origEnd = (indexMap[foundAt + needleLen - 1] ?? origStart) + 1;
    ranges.push({ start: origStart, end: origEnd });
    cursor = foundAt + needleLen;
  }

  return ranges;
}

/**
 * Search a single meeting's chronologically ordered transcript segments.
 *
 * Matching scope: literal, case-insensitive substring matching within individual
 * `transcript_segments` (not phrases spanning across separate segments), matching
 * backend `GET /api/v1/meetings/{id}/transcript?search=` semantics.
 */
export function searchTranscriptSegments(
  orderedSegments: readonly TranscriptSegment[],
  rawQuery: string
): TranscriptSearchResult {
  const normalizedQuery = normalizeTranscriptSearchQuery(rawQuery);
  if (!normalizedQuery) {
    return {
      rawQuery,
      normalizedQuery: "",
      isActiveQuery: false,
      matches: [],
      matchingTurnCount: 0,
      totalOccurrenceCount: 0,
    };
  }

  const matches: TranscriptSearchMatch[] = [];
  let totalOccurrenceCount = 0;

  for (const segment of orderedSegments) {
    const ranges = findTextMatchRanges(segment.text, normalizedQuery);
    if (ranges.length > 0) {
      matches.push({
        segment,
        ranges,
        matchIndex: matches.length,
      });
      totalOccurrenceCount += ranges.length;
    }
  }

  return {
    rawQuery,
    normalizedQuery,
    isActiveQuery: true,
    matches,
    matchingTurnCount: matches.length,
    totalOccurrenceCount,
  };
}
