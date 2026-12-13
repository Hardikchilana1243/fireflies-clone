import type { MeetingDetail, TranscriptSegment } from "@/lib/api";
import { formatTimestampMs } from "./format-timestamp";

export type ExportKind = "transcript" | "summary";
export type ExportFormat = "txt" | "md";

export interface TranscriptExportOptions {
  includeSpeakers: boolean;
  includeTimestamps: boolean;
}

/** Build a filesystem-safe download filename ending in `.txt` or `.md`. */
export function buildSafeExportFilename(
  title: string,
  kind: ExportKind,
  format: ExportFormat
): string {
  const normalized = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const stem = normalized || "meeting";
  return `${stem}-${kind}.${format}`;
}

export function formatUtcIsoReadable(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
}

/** Generate full TXT or Markdown transcript content from current meeting segments. */
export function buildTranscriptExportContent(
  meeting: MeetingDetail,
  orderedSegments: TranscriptSegment[],
  format: ExportFormat,
  options: TranscriptExportOptions
): string {
  const speakerById = new Map<number, string>();
  for (const p of meeting.participants) {
    speakerById.set(p.id, p.name);
  }

  const lines: string[] = [];
  const formattedDate = formatUtcIsoReadable(meeting.meeting_date);

  if (format === "md") {
    lines.push(`# ${meeting.title} — Transcript`);
    lines.push("");
    lines.push(`- **Date:** ${formattedDate}`);
    if (meeting.participants.length > 0) {
      lines.push(
        `- **Participants:** ${meeting.participants.map((p) => p.name).join(", ")}`
      );
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  } else {
    lines.push(`${meeting.title} — Transcript`);
    lines.push(`Date: ${formattedDate}`);
    if (meeting.participants.length > 0) {
      lines.push(
        `Participants: ${meeting.participants.map((p) => p.name).join(", ")}`
      );
    }
    lines.push("");
    lines.push("----------------------------------------");
    lines.push("");
  }

  if (orderedSegments.length === 0) {
    lines.push("No transcript segments recorded for this meeting.");
    return `${lines.join("\n")}\n`;
  }

  for (const seg of orderedSegments) {
    const speakerName =
      seg.speaker?.name ?? speakerById.get(seg.participant_id ?? -1) ?? "Speaker";
    const ts = formatTimestampMs(seg.start_ms);

    if (format === "md") {
      const prefixParts: string[] = [];
      if (options.includeTimestamps) prefixParts.push(`\`[${ts}]\``);
      if (options.includeSpeakers) prefixParts.push(`**${speakerName}**`);
      const prefix = prefixParts.length > 0 ? `${prefixParts.join(" ")}: ` : "";
      lines.push(`${prefix}${seg.text}`);
      lines.push("");
    } else {
      const prefixParts: string[] = [];
      if (options.includeTimestamps) prefixParts.push(`[${ts}]`);
      if (options.includeSpeakers) prefixParts.push(speakerName);
      const prefix = prefixParts.length > 0 ? `${prefixParts.join(" ")}: ` : "";
      lines.push(`${prefix}${seg.text}`);
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

/** Generate full TXT or Markdown meeting summary export (title, date, overview, notes, topics, chapters, action items). */
export function buildSummaryExportContent(
  meeting: MeetingDetail,
  format: ExportFormat
): string {
  const formattedDate = formatUtcIsoReadable(meeting.meeting_date);
  const overview = meeting.summary?.overview?.trim() || "No overview recorded.";
  const notes = meeting.summary?.notes?.trim() || "No detailed notes recorded.";
  const orderedChapters = [...meeting.chapters].sort(
    (a, b) => a.start_ms - b.start_ms || a.id - b.id
  );
  const orderedTopics = [...meeting.key_topics].sort(
    (a, b) => a.position - b.position || a.id - b.id
  );
  const participantById = new Map<number, string>();
  for (const p of meeting.participants) {
    participantById.set(p.id, p.name);
  }

  const lines: string[] = [];

  if (format === "md") {
    lines.push(`# ${meeting.title} — Meeting Summary`);
    lines.push("");
    lines.push(`- **Date:** ${formattedDate}`);
    if (meeting.participants.length > 0) {
      lines.push(
        `- **Participants:** ${meeting.participants.map((p) => p.name).join(", ")}`
      );
    }
    lines.push("");
    lines.push("## Overview");
    lines.push("");
    lines.push(overview);
    lines.push("");
    lines.push("## Notes");
    lines.push("");
    lines.push(notes);
    lines.push("");
    lines.push("## Key Topics");
    lines.push("");
    if (orderedTopics.length === 0) {
      lines.push("_No key topics extracted._");
    } else {
      for (const topic of orderedTopics) {
        lines.push(`- ${topic.name}`);
      }
    }
    lines.push("");
    lines.push("## Chapters");
    lines.push("");
    if (orderedChapters.length === 0) {
      lines.push("_No chapters defined._");
    } else {
      for (const chapter of orderedChapters) {
        const ts = formatTimestampMs(chapter.start_ms);
        const summaryPart = chapter.description ? ` — ${chapter.description}` : "";
        lines.push(`- **\`${ts}\` ${chapter.title}**${summaryPart}`);
      }
    }
    lines.push("");
    lines.push("## Action Items");
    lines.push("");
    if (meeting.action_items.length === 0) {
      lines.push("_No action items recorded._");
    } else {
      for (const item of meeting.action_items) {
        const box = item.is_completed ? "[x]" : "[ ]";
        const meta: string[] = [];
        const assigneeName =
          item.assignee?.name ??
          (item.assignee_id ? participantById.get(item.assignee_id) : undefined);
        if (assigneeName) meta.push(`Assignee: ${assigneeName}`);
        if (item.due_date) meta.push(`Due: ${item.due_date.slice(0, 10)}`);
        const suffix = meta.length > 0 ? ` _(${meta.join(" · ")})_` : "";
        lines.push(`- ${box} ${item.description}${suffix}`);
      }
    }
  } else {
    lines.push(`${meeting.title} — Meeting Summary`);
    lines.push(`Date: ${formattedDate}`);
    if (meeting.participants.length > 0) {
      lines.push(
        `Participants: ${meeting.participants.map((p) => p.name).join(", ")}`
      );
    }
    lines.push("");
    lines.push("OVERVIEW");
    lines.push("----------------------------------------");
    lines.push(overview);
    lines.push("");
    lines.push("NOTES");
    lines.push("----------------------------------------");
    lines.push(notes);
    lines.push("");
    lines.push("KEY TOPICS");
    lines.push("----------------------------------------");
    if (orderedTopics.length === 0) {
      lines.push("No key topics extracted.");
    } else {
      for (const topic of orderedTopics) {
        lines.push(`- ${topic.name}`);
      }
    }
    lines.push("");
    lines.push("CHAPTERS");
    lines.push("----------------------------------------");
    if (orderedChapters.length === 0) {
      lines.push("No chapters defined.");
    } else {
      for (const chapter of orderedChapters) {
        const ts = formatTimestampMs(chapter.start_ms);
        const summaryPart = chapter.description ? ` - ${chapter.description}` : "";
        lines.push(`[${ts}] ${chapter.title}${summaryPart}`);
      }
    }
    lines.push("");
    lines.push("ACTION ITEMS");
    lines.push("----------------------------------------");
    if (meeting.action_items.length === 0) {
      lines.push("No action items recorded.");
    } else {
      for (const item of meeting.action_items) {
        const state = item.is_completed ? "[COMPLETED]" : "[OPEN]";
        const meta: string[] = [];
        const assigneeName =
          item.assignee?.name ??
          (item.assignee_id ? participantById.get(item.assignee_id) : undefined);
        if (assigneeName) meta.push(`Assignee: ${assigneeName}`);
        if (item.due_date) meta.push(`Due: ${item.due_date.slice(0, 10)}`);
        const suffix = meta.length > 0 ? ` (${meta.join("; ")})` : "";
        lines.push(`${state} ${item.description}${suffix}`);
      }
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

/** Trigger browser download via Blob URL with clean object cleanup. */
export function triggerTextDownload(
  filename: string,
  content: string,
  format: ExportFormat
): void {
  const mimeType =
    format === "md"
      ? "text/markdown;charset=utf-8"
      : "text/plain;charset=utf-8";
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
