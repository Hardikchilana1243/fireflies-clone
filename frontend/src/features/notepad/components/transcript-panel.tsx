"use client";

import * as React from "react";
import {
  FileText,
  LocateFixed,
  Maximize2,
  Minimize2,
  Pencil,
  Search,
} from "lucide-react";
import type { TranscriptSegment as TranscriptSegmentType } from "@/lib/api";
import { Button, EmptyState, IconButton, Tooltip, notify } from "@/components/ui";
import { sortTranscriptSegments } from "../utils/transcript-sync";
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
    () => sortTranscriptSegments(segments),
    [segments]
  );

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [isFollowingPlayback, setIsFollowingPlayback] = React.useState(true);
  const lastScrolledSegmentIdRef = React.useRef<number | null>(null);

  const scrollActiveSegmentIntoView = React.useCallback(
    (segmentId: number, force = false) => {
      const container = scrollRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(
        `[data-segment-id="${segmentId}"]`
      );
      if (!target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const margin = 12;
      const isVisible =
        targetRect.top >= containerRect.top + margin &&
        targetRect.bottom <= containerRect.bottom - margin;

      if (!force && isVisible) {
        return;
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const offsetTop =
        targetRect.top - containerRect.top + container.scrollTop - container.clientHeight / 3;

      container.scrollTo({
        top: Math.max(0, offsetTop),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    []
  );

  // Auto-scroll only the transcript container when activeSegmentId changes and auto-follow is enabled
  React.useEffect(() => {
    if (activeSegmentId === null) {
      lastScrolledSegmentIdRef.current = null;
      return;
    }
    if (!isFollowingPlayback) return;
    if (lastScrolledSegmentIdRef.current === activeSegmentId) return;

    lastScrolledSegmentIdRef.current = activeSegmentId;
    scrollActiveSegmentIntoView(activeSegmentId);
  }, [activeSegmentId, isFollowingPlayback, scrollActiveSegmentIntoView]);

  // Restore scroll alignment when transcript panel expands/remounts
  React.useEffect(() => {
    if (activeSegmentId !== null && isFollowingPlayback) {
      scrollActiveSegmentIntoView(activeSegmentId, true);
    }
  }, [isExpanded]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUserScrollIntent = () => {
    if (activeSegmentId !== null && isFollowingPlayback) {
      setIsFollowingPlayback(false);
    }
  };

  const handleResumeFollow = () => {
    setIsFollowingPlayback(true);
    if (activeSegmentId !== null) {
      lastScrolledSegmentIdRef.current = activeSegmentId;
      scrollActiveSegmentIntoView(activeSegmentId, true);
    }
  };

  const handleSegmentSeek = (startMs: number) => {
    setIsFollowingPlayback(true);
    onSeek?.(startMs);
  };

  return (
    <section
      aria-label="Meeting transcript"
      className="relative flex h-full min-w-0 flex-col bg-ff-surface"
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
          {!isFollowingPlayback && activeSegmentId !== null ? (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<LocateFixed className="h-3 w-3" />}
              onClick={handleResumeFollow}
              className="h-7 px-2 text-[11px]"
            >
              Follow playback
            </Button>
          ) : null}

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
      <div
        ref={scrollRef}
        data-testid="transcript-scroll-region"
        onWheel={handleUserScrollIntent}
        onTouchMove={handleUserScrollIntent}
        className="ff-scroll-region flex-1 px-3 py-3 lg:px-4 lg:py-4"
      >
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
                onSeek={handleSegmentSeek}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
