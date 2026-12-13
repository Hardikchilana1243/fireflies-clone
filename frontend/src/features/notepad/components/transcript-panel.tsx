"use client";

import * as React from "react";
import {
  FileText,
  Maximize2,
  Minimize2,
  Pencil,
  Search,
} from "lucide-react";
import type { TranscriptSegment as TranscriptSegmentType } from "@/lib/api";
import { EmptyState, IconButton, Tooltip, notify } from "@/components/ui";
import { TranscriptSegment } from "./transcript-segment";

export interface TranscriptPanelProps {
  segments: TranscriptSegmentType[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSeek?: (startMs: number) => void;
  activeSegmentId?: number | null;
}

/** Reference-matched Fireflies right-side Transcript panel (`notepad_05.png`, `search_07.png`). */
export function TranscriptPanel({
  segments,
  isExpanded,
  onToggleExpand,
  onSeek,
  activeSegmentId = null,
}: TranscriptPanelProps) {
  const orderedSegments = React.useMemo(
    () =>
      [...segments].sort((a, b) =>
        a.start_ms !== b.start_ms ? a.start_ms - b.start_ms : a.id - b.id
      ),
    [segments]
  );

  return (
    <section
      aria-label="Meeting transcript"
      className="flex h-full min-w-0 flex-col bg-ff-surface"
    >
      {/* Transcript Toolbar Header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-ff-border px-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-[13px] font-semibold text-ff-heading">Transcript</h2>
          <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
            {orderedSegments.length} {orderedSegments.length === 1 ? "turn" : "turns"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Tooltip content="Search transcript (Phase 16)" side="bottom">
            <IconButton
              aria-label="Search transcript placeholder"
              variant="ghost"
              size="sm"
              onClick={() =>
                notify.info("Transcript search arrives in Phase 16", {
                  description:
                    "In-transcript keyword search, match highlighting, and next/prev jump land in Phase 16.",
                })
              }
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <Tooltip content="Edit transcript (Phase 18)" side="bottom">
            <IconButton
              aria-label="Edit transcript placeholder"
              variant="ghost"
              size="sm"
              onClick={() =>
                notify.info("Transcript editing arrives in Phase 18", {
                  description:
                    "Persistent segment add/edit/delete via /meetings/{id}/transcript connects in Phase 18.",
                })
              }
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <Tooltip
            content={isExpanded ? "Restore split view" : "Expand transcript"}
            side="bottom"
          >
            <IconButton
              aria-label={isExpanded ? "Restore split view" : "Expand transcript panel"}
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
      </div>

      {/* Scrollable Transcript Turns */}
      <div className="ff-scroll-region flex-1 px-3 py-3 lg:px-4 lg:py-4">
        {orderedSegments.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No transcript segments yet"
            description="This meeting currently has no persisted speaker-labeled transcript turns."
          />
        ) : (
          <div className="space-y-1.5">
            {orderedSegments.map((segment) => (
              <TranscriptSegment
                key={segment.id}
                segment={segment}
                isActive={activeSegmentId === segment.id}
                onSeek={onSeek}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
