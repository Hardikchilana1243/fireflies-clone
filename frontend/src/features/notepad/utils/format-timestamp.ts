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
