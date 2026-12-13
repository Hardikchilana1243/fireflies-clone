import type { SummarySource } from "@/lib/api";

export type NotepadToolId =
  | "smart-search"
  | "index"
  | "soundbites"
  | "comments"
  | "bookmarks";

export type NotepadExpandMode = "split" | "summary" | "transcript";

export type SummarySectionId =
  | "section-keywords"
  | "section-overview"
  | "section-notes"
  | "section-chapters"
  | "section-actions";

export type SafeNoteBlock =
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "paragraph"; text: string };

/**
 * Parse Markdown-like meeting notes safely into structured React blocks without
 * interpreting raw HTML or executable URLs.
 */
export function parseSafeNoteBlocks(rawNotes: string): SafeNoteBlock[] {
  const lines = rawNotes.split(/\r?\n/);
  const blocks: SafeNoteBlock[] = [];
  let listBuffer: string[] = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: "list", items: listBuffer });
      listBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushList();
      blocks.push({ type: "heading", text: headingMatch[1].trim() });
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/) ?? trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (bulletMatch) {
      listBuffer.push(bulletMatch[1].trim());
      continue;
    }

    flushList();
    blocks.push({ type: "paragraph", text: trimmed });
  }

  flushList();
  return blocks;
}

export function buildCopyableSummaryText(params: {
  title: string;
  overview: string | null;
  notes: string | null;
  source: SummarySource | null;
  actionItems: Array<{ description: string; is_completed: boolean; assigneeName?: string | null }>;
  topics: string[];
}): string {
  const parts: string[] = [params.title];
  if (params.topics.length > 0) {
    parts.push("", `Keywords: ${params.topics.join(", ")}`);
  }
  if (params.overview) {
    parts.push("", "Overview", params.overview);
  }
  if (params.notes) {
    parts.push("", "Notes", params.notes);
  }
  if (params.actionItems.length > 0) {
    parts.push("", "Action Items");
    for (const item of params.actionItems) {
      const check = item.is_completed ? "[x]" : "[ ]";
      const owner = item.assigneeName ? ` (${item.assigneeName})` : "";
      parts.push(`- ${check} ${item.description}${owner}`);
    }
  }
  return parts.join("\n");
}
