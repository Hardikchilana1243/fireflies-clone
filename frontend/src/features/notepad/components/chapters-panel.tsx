"use client";

import { Clock } from "lucide-react";
import type { MeetingChapter } from "@/lib/api";
import { formatTimestampMs } from "../utils/format-timestamp";

export interface ChaptersPanelProps {
  chapters: MeetingChapter[];
  onSeek?: (startMs: number) => void;
}

/** Timestamped meeting chapters list prepared with shared `onSeek` callback for Phase 15. */
export function ChaptersPanel({ chapters, onSeek }: ChaptersPanelProps) {
  if (chapters.length === 0) {
    return (
      <div className="rounded-ff-sm border border-dashed border-ff-border bg-ff-subcard px-4 py-5 text-center">
        <p className="ff-meta">No chapters recorded for this meeting.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {chapters.map((chapter) => (
        <div
          key={chapter.id}
          className="rounded-ff-sm border border-ff-border bg-ff-subcard px-3.5 py-2.5 transition-colors hover:border-ff-border-strong"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-ff-heading">
              {chapter.title}
            </h4>
            <button
              type="button"
              onClick={() => onSeek?.(chapter.start_ms)}
              aria-label={`Jump to chapter ${chapter.title} at ${formatTimestampMs(chapter.start_ms)}`}
              title={`Seek to ${formatTimestampMs(chapter.start_ms)}`}
              className="ff-motion-control inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-ff-xs px-1.5 py-0.5 text-[12px] font-medium text-ff-link ff-tabular-time hover:bg-ff-brand-tint hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{formatTimestampMs(chapter.start_ms)}</span>
              {chapter.end_ms !== null ? (
                <span className="text-ff-ink-muted">
                  – {formatTimestampMs(chapter.end_ms)}
                </span>
              ) : null}
            </button>
          </div>
          {chapter.description ? (
            <p className="mt-1 text-[13px] leading-[1.5] text-ff-ink-secondary">
              {chapter.description}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
