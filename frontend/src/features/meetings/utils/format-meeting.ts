import type { MeetingListItem, MeetingSource } from "@/lib/api";

export interface MeetingDateGroupData {
  key: string;
  heading: string;
  meetings: MeetingListItem[];
}

const UTC_DATE_KEY_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "UTC",
});

const UTC_GROUP_HEADING_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const UTC_SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const UTC_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "UTC",
});

const UTC_FULL_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function parseMeetingDate(isoDate: string): Date | null {
  const parsed = new Date(isoDate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Canonical UTC calendar day key (`YYYY-MM-DD`), matching backend `date_from`/`date_to` filtering. */
export function getMeetingDateGroupKey(isoDate: string): string {
  const date = parseMeetingDate(isoDate);
  if (!date) return "unknown";
  return UTC_DATE_KEY_FORMATTER.format(date);
}

/** Reference-style section heading (`Fri, Dec 11`). */
export function formatDateGroupHeading(isoDate: string): string {
  const date = parseMeetingDate(isoDate);
  if (!date) return "Unknown date";
  return UTC_GROUP_HEADING_FORMATTER.format(date);
}

/** Compact meeting row date (`Dec 11`). */
export function formatMeetingShortDate(isoDate: string): string {
  const date = parseMeetingDate(isoDate);
  if (!date) return "Unknown date";
  return UTC_SHORT_DATE_FORMATTER.format(date);
}

/** Compact meeting row time (`4:30 PM`). */
export function formatMeetingTime(isoDate: string): string {
  const date = parseMeetingDate(isoDate);
  if (!date) return "";
  return UTC_TIME_FORMATTER.format(date);
}

/** Full timestamp string for Details drawer (`Fri, Dec 11, 2026 · 4:30 PM UTC`). */
export function formatMeetingFullDateTime(isoDate: string): string {
  const date = parseMeetingDate(isoDate);
  if (!date) return "Unknown date";
  return `${UTC_FULL_DATE_FORMATTER.format(date)} · ${UTC_TIME_FORMATTER.format(date)} UTC`;
}

/** Format `duration_seconds` into compact Fireflies labels (`0 min`, `< 1 min`, `10 min`, `1 hr 15 min`). */
export function formatDurationLabel(durationSeconds: number): string {
  const safe = Math.max(0, Math.floor(durationSeconds));
  if (safe === 0) return "0 min";
  if (safe < 60) return "< 1 min";

  const totalMinutes = Math.round(safe / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

/** Human-readable label for database `MeetingSource` values. */
export function formatSourceLabel(source: MeetingSource): string {
  switch (source) {
    case "uploaded":
      return "Uploaded transcript";
    case "manual":
      return "Manual entry";
    case "seeded":
    default:
      return "Seeded meeting";
  }
}

/** Deterministically group meetings by UTC calendar date while preserving backend ordering without duplicate headers. */
export function groupMeetingsByDate(items: MeetingListItem[]): MeetingDateGroupData[] {
  const groups: MeetingDateGroupData[] = [];
  const byKey = new Map<string, MeetingDateGroupData>();

  for (const meeting of items) {
    const key = getMeetingDateGroupKey(meeting.meeting_date);
    let existing = byKey.get(key);
    if (!existing) {
      existing = {
        key,
        heading: formatDateGroupHeading(meeting.meeting_date),
        meetings: [],
      };
      byKey.set(key, existing);
      groups.push(existing);
    }
    existing.meetings.push(meeting);
  }

  return groups;
}
