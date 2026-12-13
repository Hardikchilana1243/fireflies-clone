"use client";

import { Bookmark, MessageSquare, Scissors, X } from "lucide-react";
import type { MeetingDetail } from "@/lib/api";
import { Avatar, Badge, IconButton } from "@/components/ui";
import { formatTimestampMs } from "../utils/format-timestamp";
import type { NotepadToolId, SummarySectionId } from "../utils/safe-notes";

export interface NotepadToolDrawerProps {
  activeTool: NotepadToolId | null;
  meeting: MeetingDetail;
  onClose: () => void;
  onJumpToSection: (sectionId: SummarySectionId) => void;
}

const SECTION_LINKS: Array<{ id: SummarySectionId; label: string }> = [
  { id: "section-keywords", label: "Meeting Keywords" },
  { id: "section-overview", label: "Meeting Overview" },
  { id: "section-notes", label: "Meeting Notes" },
  { id: "section-chapters", label: "Chapters" },
  { id: "section-actions", label: "Action Items" },
];

const TOOL_TITLES: Record<NotepadToolId, string> = {
  "smart-search": "Smart Search",
  index: "Index",
  soundbites: "Soundbites",
  comments: "Comments",
  bookmarks: "Bookmarks",
};

/** Contextual left drawer paired with the `48px` tool rail (`notepad_04.png`, `search_07.png`). */
export function NotepadToolDrawer({
  activeTool,
  meeting,
  onClose,
  onJumpToSection,
}: NotepadToolDrawerProps) {
  if (!activeTool) return null;

  return (
    <aside
      aria-label={`${TOOL_TITLES[activeTool]} drawer`}
      className="flex h-full w-[264px] shrink-0 flex-col border-r border-ff-border bg-ff-surface"
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-ff-border px-3.5">
        <span className="text-[13px] font-semibold text-ff-heading">
          {TOOL_TITLES[activeTool]}
        </span>
        <IconButton
          aria-label="Close tool drawer"
          variant="ghost"
          size="sm"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </IconButton>
      </div>

      <div className="ff-scroll-region flex-1 space-y-5 p-3.5">
        {activeTool === "index" ? (
          <div className="space-y-1">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ff-ink-muted">
              Summary Sections
            </p>
            {SECTION_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onJumpToSection(link.id)}
                className="ff-motion-control flex w-full items-center justify-between rounded-ff-sm px-2.5 py-2 text-left text-[12px] font-medium text-ff-ink hover:bg-ff-hover hover:text-ff-heading"
              >
                <span>{link.label}</span>
                {link.id === "section-chapters" ? (
                  <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
                    {meeting.chapters.length}
                  </span>
                ) : link.id === "section-actions" ? (
                  <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
                    {meeting.action_items.length}
                  </span>
                ) : link.id === "section-keywords" ? (
                  <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
                    {meeting.key_topics.length}
                  </span>
                ) : null}
              </button>
            ))}

            {meeting.chapters.length > 0 ? (
              <div className="mt-4 border-t border-ff-border-subtle pt-4">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ff-ink-muted">
                  Chapters ({meeting.chapters.length})
                </p>
                <div className="space-y-1">
                  {meeting.chapters.map((chapter) => (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => onJumpToSection("section-chapters")}
                      className="ff-motion-control flex w-full items-start justify-between gap-2 rounded-ff-sm px-2.5 py-1.5 text-left text-[12px] text-ff-ink-secondary hover:bg-ff-hover hover:text-ff-heading"
                    >
                      <span className="min-w-0 truncate">{chapter.title}</span>
                      <span className="shrink-0 text-[11px] text-ff-link ff-tabular-time">
                        {formatTimestampMs(chapter.start_ms)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {activeTool === "smart-search" ? (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ff-ink-muted">
                Participants ({meeting.participants.length})
              </p>
              {meeting.participants.length === 0 ? (
                <p className="ff-meta">No participants recorded.</p>
              ) : (
                <div className="space-y-1.5">
                  {meeting.participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 rounded-ff-sm border border-ff-border-subtle bg-ff-subcard px-2.5 py-1.5"
                    >
                      <Avatar
                        name={p.name}
                        color={p.avatar_color}
                        shape="circle"
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-ff-heading">
                          {p.name}
                        </p>
                        {p.role ? (
                          <p className="truncate text-[11px] text-ff-ink-muted">{p.role}</p>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ff-ink-muted">
                Key Topics ({meeting.key_topics.length})
              </p>
              {meeting.key_topics.length === 0 ? (
                <p className="ff-meta">No topics extracted.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {meeting.key_topics.map((topic) => (
                    <Badge key={topic.id} variant="topic">
                      {topic.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-ff-sm border border-ff-border-subtle bg-ff-subcard p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-ff-heading">
                  AI Filters &amp; Sentiment
                </span>
                <Badge variant="neutral">Placeholder</Badge>
              </div>
              <p className="mt-1.5 text-[11px] leading-[1.45] text-ff-ink-muted">
                Sentiment scoring and talktime analytics are not computed by the local
                heuristic backend. Use the inline transcript search icon or Ctrl+K
                global search to match keywords.
              </p>
            </div>
          </div>
        ) : null}

        {activeTool === "soundbites" ||
        activeTool === "comments" ||
        activeTool === "bookmarks" ? (
          <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-4 text-center">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-ff-brand-tint text-ff-brand-ink">
              {activeTool === "soundbites" ? (
                <Scissors className="h-4 w-4" aria-hidden="true" />
              ) : activeTool === "comments" ? (
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div className="mt-3 flex justify-center">
              <Badge variant="neutral">Optional Placeholder</Badge>
            </div>
            <p className="mt-2 text-[12px] leading-[1.5] text-ff-ink-secondary">
              {activeTool === "soundbites"
                ? "Audio clip soundbites require attached meeting media and are outside the mandatory assignment scope."
                : activeTool === "comments"
                  ? "Threaded comments are optional bonus features outside mandatory requirements."
                  : "Transcript bookmarks and highlights are optional bonus features outside mandatory requirements."}
            </p>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
