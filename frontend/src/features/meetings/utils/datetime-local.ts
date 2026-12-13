/** Utilities for converting between `<input type="datetime-local">` values and UTC ISO-8601 strings. */

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Format a Date (defaults to `new Date()`) as `YYYY-MM-DDTHH:MM` in local time. Call only in client effects/handlers. */
export function toLocalDateTimeInput(date: Date = new Date()): string {
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  );
}

/** Convert a UTC ISO-8601 string into `YYYY-MM-DDTHH:MM` for `<input type="datetime-local">`. */
export function isoToLocalDateTimeInput(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return toLocalDateTimeInput(parsed);
}

/** Convert `<input type="datetime-local">` value to a canonical UTC ISO-8601 string, or `null` if invalid. */
export function localDateTimeInputToUtcIso(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/** Human-readable byte size (`420 B`, `12.4 KB`, `1.85 MB`). */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
