"use client";

import type { TranscriptSegment as TranscriptSegmentType } from "@/lib/api";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatTimestampMs } from "../utils/format-timestamp";

export interface TranscriptSegmentProps {
  segment: TranscriptSegmentType;
  isActive?: boolean;
  onSeek?: (startMs: number) => void;
}

/** Single speaker-labeled transcript turn (`notepad_05.png`, `search_07.png`) ready for Phase 15 sync. */
export function TranscriptSegment({
  segment,
  isActive = false,
  onSeek,
}: TranscriptSegmentProps) {
  const speakerName = segment.speaker?.name || "Unknown speaker";
  const speakerColor = segment.speaker?.avatar_color ?? "#5C6BC0";
  const formattedTime = formatTimestampMs(segment.start_ms);

  return (
    <article
      id={`transcript-segment-${segment.id}`}
      data-segment-id={segment.id}
      data-start-ms={segment.start_ms}
      data-active={isActive ? "true" : "false"}
      className={cn(
        "ff-motion-transcript-row rounded-ff-sm px-3 py-2.5 transition-colors",
        isActive
          ? "bg-ff-active-bg ring-1 ring-ff-border-active/35"
          : "hover:bg-ff-hover"
      )}
    >
      <div className="flex items-center gap-2">
        <Avatar
          name={speakerName}
          color={speakerColor}
          shape="square"
          size="sm"
          className="h-[var(--ff-speaker-avatar-size)] w-[var(--ff-speaker-avatar-size)] shrink-0 text-[10px]"
        />
        <span className="truncate ff-transcript-speaker">{speakerName}</span>
        <span className="text-ff-ink-muted" aria-hidden="true">
          ·
        </span>
        <button
          type="button"
          onClick={() => onSeek?.(segment.start_ms)}
          aria-label={`Jump to ${speakerName} at ${formattedTime}`}
          title="Timestamp seeking connects to playback in Phase 15"
          className="ff-timestamp shrink-0 cursor-pointer rounded-ff-xs px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
        >
          {formattedTime}
        </button>
      </div>

      <p
        className={cn(
          "mt-1.5 pl-8 ff-transcript-text",
          isActive && "text-ff-active-line font-medium"
        )}
      >
        {segment.text}
      </p>
    </article>
  );
}
