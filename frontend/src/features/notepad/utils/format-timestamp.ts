/** Format integer milliseconds to `MM:SS` or `HH:MM:SS` for transcript/chapter timestamps. */
export function formatTimestampMs(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/** Format duration seconds to `MM:SS` or `HH:MM:SS` for the bottom media player clock. */
export function formatPlayerDurationSeconds(durationSeconds: number): string {
  return formatTimestampMs(Math.max(0, Math.floor(durationSeconds)) * 1000);
}

/** Parse a route param strictly into a positive integer meeting ID, or `null` if invalid. */
export function parseMeetingId(raw: string): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

/** Human-readable summary origin label (never claims external AI when seeded/heuristic). */
export function formatSummarySourceLabel(source: string): string {
  switch (source) {
    case "seeded":
      return "Seeded summary";
    case "heuristic":
      return "Generated locally (heuristic)";
    case "mocked":
      return "Mocked summary";
    case "manual":
      return "Edited manually";
    default:
      return source;
  }
}

export const LAST_MEETINGS_URL_KEY = "ff:last-meetings-url";

/** Persist the active `/meetings?...` URL so Notepad's Back button restores library filters. */
export function saveLastMeetingsUrl(url: string): void {
  if (typeof window === "undefined") return;
  try {
    if (url.startsWith("/meetings")) {
      window.sessionStorage.setItem(LAST_MEETINGS_URL_KEY, url);
    }
  } catch {
    // Ignore storage quota or restricted mode failures
  }
}

/** Read the previously saved `/meetings?...` URL, falling back safely to `/meetings`. */
export function readLastMeetingsUrl(): string {
  if (typeof window === "undefined") return "/meetings";
  try {
    const saved = window.sessionStorage.getItem(LAST_MEETINGS_URL_KEY);
    return saved && saved.startsWith("/meetings") ? saved : "/meetings";
  } catch {
    return "/meetings";
  }
}

/** Format integer ms into editable `MM:SS` or `MM:SS.mmm` (or `HH:MM:SS(.mmm)`). */
export function formatTimestampInputMs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const millis = safe % 1000;
  const base = formatTimestampMs(safe);
  return millis > 0 ? `${base}.${String(millis).padStart(3, "0")}` : base;
}

/**
 * Parse `MM:SS`, `HH:MM:SS`, optional `.mmm`, or raw seconds (e.g. `12.5`) into integer ms.
 * Returns `null` if input cannot be parsed cleanly.
 */
export function parseTimestampInputToMs(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Raw non-negative seconds (e.g. "45" or "45.5")
  if (/^\d+(?:\.\d{1,3})?$/.test(trimmed)) {
    const sec = Number(trimmed);
    if (!Number.isFinite(sec) || sec < 0) return null;
    return Math.round(sec * 1000);
  }

  // MM:SS(.mmm) or HH:MM:SS(.mmm)
  const parts = trimmed.split(":");
  if (parts.length !== 2 && parts.length !== 3) return null;

  const secPart = parts[parts.length - 1];
  if (!/^\d{1,2}(?:\.\d{1,3})?$/.test(secPart)) return null;
  const secFloat = Number(secPart);
  if (!Number.isFinite(secFloat) || secFloat >= 60) return null;

  const minPart = parts[parts.length - 2];
  if (!/^\d+$/.test(minPart)) return null;
  const mins = Number.parseInt(minPart, 10);

  let hours = 0;
  if (parts.length === 3) {
    if (!/^\d+$/.test(parts[0])) return null;
    hours = Number.parseInt(parts[0], 10);
  } else if (mins >= 60 && parts.length === 2) {
    // Allow e.g. 90:00 if someone enters total minutes cleanly
  }

  return Math.round((hours * 3600 + mins * 60 + secFloat) * 1000);
}
