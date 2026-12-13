import type { MediaType, TranscriptSegment } from "@/lib/api";

export const PLAYBACK_SPEED_OPTIONS = [1, 1.25, 1.5, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_SPEED_OPTIONS)[number];

export type PlaybackMode = "native" | "simulated";

export interface ValidatedMediaSource {
  valid: boolean;
  url: string | null;
  mediaType: MediaType | null;
  reason: string | null;
}

/** Sort transcript segments chronologically by `start_ms`, breaking ties deterministically by `id`. */
export function sortTranscriptSegments<
  T extends Pick<TranscriptSegment, "id" | "start_ms">,
>(segments: readonly T[]): T[] {
  return [...segments].sort((a, b) =>
    a.start_ms !== b.start_ms ? a.start_ms - b.start_ms : a.id - b.id
  );
}

/**
 * Determine the active transcript segment ID for `currentTimeMs`.
 *
 * Uses half-open interval semantics (`start_ms <= currentTimeMs < end_ms`):
 * - Returns `null` during silent gaps or empty transcripts.
 * - For overlapping segments, selects the most recently started active segment.
 * - For identical `start_ms` timestamps, selects the lowest `id` deterministically.
 */
export function findActiveTranscriptSegmentId(
  orderedSegments: readonly Pick<TranscriptSegment, "id" | "start_ms" | "end_ms">[],
  currentTimeMs: number
): number | null {
  if (
    orderedSegments.length === 0 ||
    !Number.isFinite(currentTimeMs) ||
    currentTimeMs < 0
  ) {
    return null;
  }

  let active: Pick<TranscriptSegment, "id" | "start_ms"> | null = null;
  for (const segment of orderedSegments) {
    if (segment.start_ms > currentTimeMs) {
      break;
    }
    if (segment.start_ms <= currentTimeMs && currentTimeMs < segment.end_ms) {
      if (!active || segment.start_ms > active.start_ms) {
        active = segment;
      }
    }
  }

  return active ? active.id : null;
}

/** Clamp a playback timestamp in milliseconds to `[0, durationMs]`. */
export function clampPlaybackTimeMs(timeMs: number, durationMs: number): number {
  const safeDuration = Number.isFinite(durationMs) ? Math.max(0, Math.round(durationMs)) : 0;
  if (!Number.isFinite(timeMs)) return 0;
  return Math.min(Math.max(0, Math.round(timeMs)), safeDuration);
}

/** Validate whether a rate is one of the supported Fireflies playback speeds. */
export function isSupportedPlaybackRate(rate: number): rate is PlaybackRate {
  return (PLAYBACK_SPEED_OPTIONS as readonly number[]).includes(rate);
}

/**
 * Validate `media_url` and `media_type` before attempting HTML5 native playback.
 * Rejects unsafe schemes (`javascript:`, etc.) and unsupported media types.
 */
export function validateMediaSource(
  mediaUrl: string | null | undefined,
  mediaType: MediaType | null | undefined
): ValidatedMediaSource {
  const trimmed = typeof mediaUrl === "string" ? mediaUrl.trim() : "";
  if (!trimmed) {
    return {
      valid: false,
      url: null,
      mediaType: null,
      reason: null,
    };
  }

  if (mediaType !== "audio" && mediaType !== "video") {
    return {
      valid: false,
      url: null,
      mediaType: null,
      reason: "Unsupported media type for recording playback.",
    };
  }

  // Allow relative app paths like `/fixtures/sample.wav`, excluding protocol-relative `//`
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return {
      valid: true,
      url: trimmed,
      mediaType,
      reason: null,
    };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("blob:") ||
    lower.startsWith("data:audio/") ||
    lower.startsWith("data:video/")
  ) {
    return {
      valid: true,
      url: trimmed,
      mediaType,
      reason: null,
    };
  }

  return {
    valid: false,
    url: null,
    mediaType: null,
    reason: "Unsupported or unsafe recording URL.",
  };
}
