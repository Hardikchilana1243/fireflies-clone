"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  Copy,
  Maximize2,
  Minimize2,
  Pencil,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import type { MeetingDetail } from "@/lib/api";
import {
  Badge,
  Button,
  IconButton,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  notify,
} from "@/components/ui";
import {
  formatDurationLabel,
  formatMeetingFullDateTime,
  formatSourceLabel,
} from "@/features/meetings/utils/format-meeting";
import { formatSummarySourceLabel } from "../utils/format-timestamp";
import {
  buildCopyableSummaryText,
  parseSafeNoteBlocks,
  type SummarySectionId,
} from "../utils/safe-notes";
import { ActionItemsSection } from "./action-items-section";
import { ChaptersPanel } from "./chapters-panel";

export interface SummaryPanelProps {
  meeting: MeetingDetail;
  activeTab: "notes" | "chapters";
  onActiveTabChange: (tab: "notes" | "chapters") => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSeek?: (startMs: number) => void;
  jumpTarget?: { sectionId: SummarySectionId; token: number } | null;
}

function renderSafeInlineText(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = pattern.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${match.index}`} className="font-semibold text-ff-heading">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${match.index}`}
          className="rounded-ff-xs bg-ff-neutral-active px-1 py-0.5 font-mono text-[12px] text-ff-heading"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

/** Reference-matched Fireflies General Summary panel (`notepad_05.png`, `summaries_04.png`). */
export function SummaryPanel({
  meeting,
  activeTab,
  onActiveTabChange,
  isExpanded,
  onToggleExpand,
  onSeek,
  jumpTarget,
}: SummaryPanelProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!jumpTarget) return;
    window.requestAnimationFrame(() => {
      const targetEl = scrollRef.current?.querySelector(
        `#${jumpTarget.sectionId}`
      );
      targetEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [jumpTarget]);

  const rawNotes = meeting.summary?.notes ?? "";
  const noteBlocks = React.useMemo(
    () => (rawNotes ? parseSafeNoteBlocks(rawNotes) : []),
    [rawNotes]
  );

  const handleCopySummary = async () => {
    const text = buildCopyableSummaryText({
      title: meeting.title,
      overview: meeting.summary?.overview ?? null,
      notes: meeting.summary?.notes ?? null,
      source: meeting.summary?.source ?? null,
      actionItems: meeting.action_items.map((item) => ({
        description: item.description,
        is_completed: item.is_completed,
        assigneeName: item.assignee?.name ?? null,
      })),
      topics: meeting.key_topics.map((topic) => topic.name),
    });
    try {
      await navigator.clipboard.writeText(text);
      notify.success("Summary copied to clipboard");
    } catch {
      notify.info("Unable to access clipboard", {
        description: "Select and copy the summary text manually.",
      });
    }
  };

  return (
    <section
      aria-label="Meeting summary and notes"
      className="flex h-full min-w-0 flex-col bg-ff-surface"
    >
      {/* Centered Panel Tab Bar matching `notepad_04.png` / `summaries_04.png` */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-ff-border px-4 lg:px-6">
        <div className="w-8 shrink-0" aria-hidden="true" />
        <Tabs
          value={activeTab}
          onValueChange={(value) => onActiveTabChange(value as "notes" | "chapters")}
        >
          <TabsList variant="segmented" aria-label="Summary view tabs">
            <TabsTrigger value="notes" variant="segmented">
              Notes
            </TabsTrigger>
            <TabsTrigger value="chapters" variant="segmented">
              Chapters · {meeting.chapters.length}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Tooltip
          content={isExpanded ? "Restore split view" : "Expand summary"}
          side="bottom"
        >
          <IconButton
            aria-label={isExpanded ? "Restore split view" : "Expand summary panel"}
            variant="ghost"
            size="sm"
            onClick={onToggleExpand}
          >
            {isExpanded ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </IconButton>
        </Tooltip>
      </div>

      {/* Scrollable Summary Content */}
      <div
        ref={scrollRef}
        className="ff-scroll-region flex-1 px-5 py-5 lg:px-8 lg:py-6"
      >
        <div className="mx-auto max-w-[760px] space-y-6">
          {/* Meeting Heading & Real Metadata */}
          <div>
            <h1 className="ff-heading-meeting">{meeting.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 ff-meta ff-tabular-time">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatMeetingFullDateTime(meeting.meeting_date)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDurationLabel(meeting.duration_seconds)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {meeting.participants.length}{" "}
                {meeting.participants.length === 1 ? "participant" : "participants"}
              </span>
              <Badge variant="neutral">{formatSourceLabel(meeting.source)}</Badge>
            </div>
            {meeting.description ? (
              <p className="mt-3 text-[13px] leading-[1.55] text-ff-ink-secondary">
                {meeting.description}
              </p>
            ) : null}
          </div>

          {/* General Summary Toolbar (`notepad_05.png` / `summaries_04.png`) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-ff-border-subtle py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ff-brand-ink">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>General Summary</span>
              </span>
              {meeting.summary ? (
                <Badge variant="neutral">
                  {formatSummarySourceLabel(meeting.summary.source)}
                </Badge>
              ) : null}
            </div>

            <div className="flex items-center gap-1">
              <Tooltip content="Copy summary" side="bottom">
                <IconButton
                  aria-label="Copy summary"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopySummary}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              </Tooltip>
              <Tooltip content="Edit summary (Phase 17)" side="bottom">
                <Button
                  variant="ghost"
                  size="sm"
                  leadingIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() =>
                    notify.info("Summary editing arrives in Phase 17", {
                      description:
                        "Persistent PATCH /meetings/{id}/summary editing connects in Phase 17.",
                    })
                  }
                  className="h-7 text-[12px]"
                >
                  Edit
                </Button>
              </Tooltip>
              <Tooltip content="Regenerate summary (Phase 17)" side="bottom">
                <IconButton
                  aria-label="Regenerate summary placeholder"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    notify.info("Summary regeneration arrives in Phase 17", {
                      description:
                        "Confirmed regeneration against /intelligence/regenerate connects in Phase 17.",
                    })
                  }
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              </Tooltip>
            </div>
          </div>

          {activeTab === "chapters" ? (
            <div id="section-chapters" className="space-y-3">
              <h2 className="ff-heading-section">Chapters</h2>
              <ChaptersPanel chapters={meeting.chapters} onSeek={onSeek} />
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. Meeting Keywords (`key_topics`) */}
              <div id="section-keywords" className="space-y-2.5">
                <h2 className="ff-heading-section">Keywords</h2>
                {meeting.key_topics.length === 0 ? (
                  <p className="ff-meta">No key topics recorded for this meeting.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {meeting.key_topics.map((topic) => (
                      <Badge key={topic.id} variant="topic" title={topic.description ?? undefined}>
                        {topic.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Meeting Overview */}
              <div id="section-overview" className="space-y-2">
                <h2 className="ff-heading-section">Overview</h2>
                {meeting.summary?.overview ? (
                  <p className="ff-body text-ff-ink">{meeting.summary.overview}</p>
                ) : (
                  <div className="rounded-ff-sm border border-dashed border-ff-border bg-ff-subcard px-4 py-5 text-center">
                    <p className="ff-meta">No summary overview recorded for this meeting.</p>
                  </div>
                )}
              </div>

              {/* 3. Meeting Notes (safe structured rendering without raw HTML) */}
              <div id="section-notes" className="space-y-2.5">
                <h2 className="ff-heading-section">Notes</h2>
                {noteBlocks.length === 0 ? (
                  <p className="ff-meta">No structured notes recorded for this meeting.</p>
                ) : (
                  <div className="space-y-3">
                    {noteBlocks.map((block, index) => {
                      if (block.type === "heading") {
                        return (
                          <h3
                            key={`heading-${index}`}
                            className="pt-1 text-[13px] font-semibold text-ff-heading"
                          >
                            {block.text}
                          </h3>
                        );
                      }
                      if (block.type === "list") {
                        return (
                          <ul
                            key={`list-${index}`}
                            className="list-disc space-y-1.5 pl-5 ff-body text-ff-ink"
                          >
                            {block.items.map((item, itemIdx) => (
                              <li key={`item-${index}-${itemIdx}`}>
                                {renderSafeInlineText(item, `li-${index}-${itemIdx}`)}
                              </li>
                            ))}
                          </ul>
                        );
                      }
                      return (
                        <p key={`p-${index}`} className="ff-body text-ff-ink">
                          {renderSafeInlineText(block.text, `p-${index}`)}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 4. Chapters Preview */}
              <div id="section-chapters" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="ff-heading-section">Chapters</h2>
                  {meeting.chapters.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => onActiveTabChange("chapters")}
                      className="text-[12px] font-medium text-ff-brand-ink hover:underline"
                    >
                      Open chapters tab
                    </button>
                  ) : null}
                </div>
                <ChaptersPanel chapters={meeting.chapters} onSeek={onSeek} />
              </div>

              {/* 5. Action Items Read View */}
              <div id="section-actions" className="space-y-2.5">
                <h2 className="ff-heading-section">Action items</h2>
                <ActionItemsSection actionItems={meeting.action_items} />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
