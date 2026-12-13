"use client";

import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";
import { Badge, IconButton, Tooltip } from "@/components/ui";
import { formatTimestampMs } from "../utils/format-timestamp";

export interface MediaPlayerProps {
  currentTimeMs: number;
  durationMs: number;
  isPlaying: boolean;
  playbackRate: number;
  hasMedia: boolean;
  mediaType?: "audio" | "video" | null;
  onSeek: (timeMs: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onPlaybackRateChange: (rate: number) => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2] as const;

/** Docked `54px` bottom Media Player foundation (`notepad_04.png`, `search_07.png`). */
export function MediaPlayer({
  currentTimeMs,
  durationMs,
  isPlaying,
  playbackRate,
  hasMedia,
  mediaType,
  onSeek,
  onPlay,
  onPause,
  onPlaybackRateChange,
}: MediaPlayerProps) {
  const safeDuration = Math.max(0, durationMs);
  const clampedCurrent = Math.min(Math.max(0, currentTimeMs), safeDuration);
  const progressPct = safeDuration > 0 ? (clampedCurrent / safeDuration) * 100 : 0;

  return (
    <footer
      aria-label="Meeting media player"
      className="relative z-20 flex shrink-0 flex-col border-t border-ff-border bg-ff-surface"
      style={{ height: "var(--ff-player-height)" }}
    >
      {/* Top Hairline Seek Bar */}
      <div className="relative h-1 w-full bg-ff-neutral-active">
        <div
          className="absolute inset-y-0 left-0 bg-ff-brand"
          style={{ width: `${progressPct}%` }}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={Math.max(1000, safeDuration)}
          step={1000}
          value={clampedCurrent}
          aria-label="Seek playback position"
          title="Playback seek synchronization activates in Phase 15"
          onChange={(event) => onSeek(Number(event.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {/* Controls Row */}
      <div className="flex flex-1 items-center justify-between gap-3 px-4">
        {/* Left: Current / Total Time */}
        <div className="flex min-w-0 items-center gap-2 text-[12px] font-medium ff-tabular-time">
          <span className="text-ff-heading">{formatTimestampMs(clampedCurrent)}</span>
          <span className="text-ff-ink-muted">/</span>
          <span className="text-ff-ink-muted">{formatTimestampMs(safeDuration)}</span>
        </div>

        {/* Center: Transport Controls */}
        <div className="flex items-center gap-2">
          <label htmlFor="notepad-speed-select" className="sr-only">
            Playback speed
          </label>
          <select
            id="notepad-speed-select"
            value={playbackRate}
            onChange={(event) => onPlaybackRateChange(Number(event.target.value))}
            title="Playback speed activates in Phase 15"
            className="h-7 rounded-ff-sm border border-ff-border bg-ff-input px-1.5 text-[11px] font-medium text-ff-ink ff-tabular-time focus:outline-none focus:ring-2 focus:ring-ff-focus-ring"
          >
            {SPEED_OPTIONS.map((rate) => (
              <option key={rate} value={rate}>
                {rate}x
              </option>
            ))}
          </select>

          <Tooltip content="Back 15s (Phase 15)" side="top">
            <IconButton
              aria-label="Rewind 15 seconds"
              variant="ghost"
              size="sm"
              onClick={() => onSeek(Math.max(0, clampedCurrent - 15_000))}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <Tooltip
            content={
              isPlaying
                ? "Pause (Phase 15)"
                : "Play foundation (Sync activates in Phase 15)"
            }
            side="top"
          >
            <button
              type="button"
              aria-label={isPlaying ? "Pause playback" : "Play recording"}
              onClick={() => (isPlaying ? onPause() : onPlay())}
              className="ff-motion-control inline-flex h-9 w-9 items-center justify-center rounded-full bg-ff-brand text-white hover:bg-ff-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-ff-surface"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </Tooltip>

          <Tooltip content="Forward 15s (Phase 15)" side="top">
            <IconButton
              aria-label="Forward 15 seconds"
              variant="ghost"
              size="sm"
              onClick={() => onSeek(Math.min(safeDuration, clampedCurrent + 15_000))}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </div>

        {/* Right: Honest Media Availability Status */}
        <div className="hidden items-center gap-2 sm:flex">
          <Badge variant="neutral">
            {hasMedia
              ? `${mediaType === "video" ? "Video" : "Audio"} attached · Sync Phase 15`
              : "No recording attached · Phase 15"}
          </Badge>
        </div>
      </div>
    </footer>
  );
}
