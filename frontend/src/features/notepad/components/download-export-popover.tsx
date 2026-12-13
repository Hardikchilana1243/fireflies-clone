"use client";

import * as React from "react";
import { Download, FileText } from "lucide-react";
import type { MeetingDetail, TranscriptSegment } from "@/lib/api";
import {
  Button,
  Checkbox,
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  notify,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  buildSafeExportFilename,
  buildSummaryExportContent,
  buildTranscriptExportContent,
  triggerTextDownload,
  type ExportFormat,
  type ExportKind,
} from "../utils/export-meeting";

export interface DownloadExportPopoverProps {
  meeting: MeetingDetail;
  orderedSegments: TranscriptSegment[];
}

/** Reference-matched Download popover (`guide.fireflies.ai/articles/3319752033-Downloading-Transcripts`) beside the media player. */
export function DownloadExportPopover({
  meeting,
  orderedSegments,
}: DownloadExportPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [kind, setKind] = React.useState<ExportKind>("transcript");
  const [format, setFormat] = React.useState<ExportFormat>("md");
  const [includeSpeakers, setIncludeSpeakers] = React.useState(true);
  const [includeTimestamps, setIncludeTimestamps] = React.useState(true);

  const handleDownload = () => {
    const content =
      kind === "transcript"
        ? buildTranscriptExportContent(meeting, orderedSegments, format, {
            includeSpeakers,
            includeTimestamps,
          })
        : buildSummaryExportContent(meeting, format);
    const filename = buildSafeExportFilename(meeting.title, kind, format);
    triggerTextDownload(filename, content, format);
    notify.success(`Downloaded ${filename}`);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip content="Download transcript or summary" side="top">
        <PopoverTrigger asChild>
          <IconButton
            aria-label="Download transcript or summary"
            variant="ghost"
            size="sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </PopoverTrigger>
      </Tooltip>

      <PopoverContent
        align="end"
        side="top"
        sideOffset={10}
        className="w-[310px] p-3.5"
        aria-label="Export meeting content"
      >
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-ff-brand-ink" aria-hidden="true" />
              <h3 className="text-[13px] font-semibold text-ff-heading">
                Download Export
              </h3>
            </div>
            <span className="text-[11px] text-ff-ink-muted">TXT / Markdown</span>
          </div>

          {/* Export Content Kind */}
          <div
            role="tablist"
            aria-label="Export content type"
            className="grid grid-cols-2 gap-1 rounded-ff-sm border border-ff-border bg-ff-input p-0.5"
          >
            {(
              [
                { id: "transcript", label: "Transcript" },
                { id: "summary", label: "Summary" },
              ] as const
            ).map((tab) => {
              const selected = kind === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setKind(tab.id)}
                  className={cn(
                    "ff-motion-control rounded-[4px] px-2.5 py-1.5 text-[12px] font-medium",
                    selected
                      ? "bg-ff-segment-active text-ff-heading shadow-xs"
                      : "text-ff-ink-muted hover:text-ff-heading"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Format Selection */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-ff-ink-muted">
              Format
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "md", label: "Markdown (.md)" },
                  { id: "txt", label: "Plain Text (.txt)" },
                ] as const
              ).map((opt) => {
                const selected = format === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFormat(opt.id)}
                    className={cn(
                      "ff-motion-control rounded-ff-sm border px-2.5 py-1.5 text-left text-[12px] font-medium",
                      selected
                        ? "border-ff-brand bg-ff-brand-tint text-ff-brand-ink"
                        : "border-ff-border bg-ff-subcard text-ff-ink hover:bg-ff-hover"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transcript Options or Summary Scope Note */}
          {kind === "transcript" ? (
            <div className="space-y-2 rounded-ff-sm border border-ff-border bg-ff-subcard p-2.5">
              <p className="text-[11px] font-medium text-ff-ink-muted">
                Transcript options
              </p>
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-ff-ink">
                <Checkbox
                  checked={includeSpeakers}
                  onCheckedChange={(checked) => setIncludeSpeakers(checked === true)}
                />
                <span>Include speaker labels</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-ff-ink">
                <Checkbox
                  checked={includeTimestamps}
                  onCheckedChange={(checked) => setIncludeTimestamps(checked === true)}
                />
                <span>Include timestamps</span>
              </label>
            </div>
          ) : (
            <div className="rounded-ff-sm border border-ff-border bg-ff-subcard p-2.5 text-[11px] leading-[1.45] text-ff-ink-secondary">
              Includes meeting title, UTC date, Overview, Notes, Key Topics, Chapters, and Action Items with completion status.
            </div>
          )}

          <p className="text-[11px] text-ff-ink-muted">
            PDF export is deferred; audio download is omitted when no recording file is attached.
          </p>

          <Button
            variant="primary"
            size="sm"
            className="w-full"
            onClick={handleDownload}
          >
            Download {kind === "transcript" ? "Transcript" : "Summary"} ({format.toUpperCase()})
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
