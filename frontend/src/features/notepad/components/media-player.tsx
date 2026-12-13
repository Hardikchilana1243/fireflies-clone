"use client";

import * as React from "react";
import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";
import type { MeetingDetail, TranscriptSegment } from "@/lib/api";
import { Badge, Button, IconButton, Tooltip } from "@/components/ui";
import { formatTimestampMs } from "../utils/format-timestamp";
import {
  PLAYBACK_SPEED_OPTIONS,
  type PlaybackMode,
  type PlaybackRate,
  type ValidatedMediaSource,
} from "../utils/transcript-sync";
import { DownloadExportPopover } from "./download-export-popover";

export interface MediaPlayerProps {
  meeting: MeetingDetail;
  orderedSegments: TranscriptSegment[];
  currentTimeMs: number;
  durationMs: number;
  isPlaying: boolean;
  playbackRate: PlaybackRate;
  playbackMode: PlaybackMode;
  validatedMedia: ValidatedMediaSource;
  mediaError: string | null;
  mediaRef: React.RefObject<HTMLMediaElement | null>;
  onSeek: (timeMs: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onPlaybackRateChange: (rate: PlaybackRate) => void;
  onUseSimulatedFallback?: () => void;
}

/** Docked `54px` bottom Media Player (`notepad_04.png`, `search_07.png`) with native & simulated playback. */
export function MediaPlayer({
  meeting,
  orderedSegments,
  currentTimeMs,
  durationMs,
  isPlaying,
  playbackRate,
  playbackMode,
  validatedMedia,
  mediaError,
  mediaRef,
  onSeek,
  onPlay,
  onPause,
  onPlaybackRateChange,
  onUseSimulatedFallback,
}: MediaPlayerProps) {
  const safeDuration = Math.max(0, durationMs);
  const clampedCurrent = Math.min(Math.max(0, currentTimeMs), safeDuration);
  const progressPct = safeDuration > 0 ? (clampedCurrent / safeDuration) * 100 : 0;

  const statusLabel =
    playbackMode === "native" && validatedMedia.valid
      ? validatedMedia.mediaType === "video"
        ? "Video recording"
        : "Audio recording"
      : "Simulated playback — no recording attached";

  return (
    <footer
      aria-label="Meeting media player"
      data-playback-mode={playbackMode}
      data-playing={isPlaying ? "true" : "false"}
      className="relative z-20 flex shrink-0 flex-col border-t border-ff-border bg-ff-surface"
      style={{ height: "var(--ff-player-height)" }}
    >
      {/* Hidden native HTML5 media element when a valid recording is attached */}
      {playbackMode === "native" && validatedMedia.valid && validatedMedia.url ? (
        validatedMedia.mediaType === "video" ? (
          <video
            ref={mediaRef as React.RefObject<HTMLVideoElement | null>}
            src={validatedMedia.url}
            preload="metadata"
            playsInline
            className="hidden"
          />
        ) : (
          <audio
            ref={mediaRef as React.RefObject<HTMLAudioElement | null>}
            src={validatedMedia.url}
            preload="metadata"
            className="hidden"
          />
        )
      ) : null}

      {/* Top Hairline Seek Bar (un-transitioned fill to prevent sync lag) */}
      <div className="group relative h-1.5 w-full bg-ff-neutral-active">
        <div
          className="absolute inset-y-0 left-0 bg-ff-brand"
          style={{ width: `${progressPct}%` }}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={safeDuration}
          step={1}
          value={clampedCurrent}
          disabled={safeDuration <= 0}
          aria-label="Seek playback position"
          aria-valuetext={`${formatTimestampMs(clampedCurrent)} of ${formatTimestampMs(safeDuration)}`}
          onChange={(event) => onSeek(Number(event.target.value))}
          className="absolute -inset-y-1.5 inset-x-0 h-4 w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      {/* Controls Row */}
      <div className="flex flex-1 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
        {/* Left: Current / Total Time */}
        <div className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium ff-tabular-time sm:gap-2">
          <span data-testid="player-current-time" className="text-ff-heading">
            {formatTimestampMs(clampedCurrent)}
          </span>
          <span className="text-ff-ink-muted">/</span>
          <span data-testid="player-total-time" className="text-ff-ink-muted">
            {formatTimestampMs(safeDuration)}
          </span>
        </div>

        {/* Center: Transport Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <label htmlFor="notepad-speed-select" className="sr-only">
            Playback speed
          </label>
          <select
            id="notepad-speed-select"
            value={playbackRate}
            onChange={(event) =>
              onPlaybackRateChange(Number(event.target.value) as PlaybackRate)
            }
            aria-label="Playback speed"
            className="h-7 rounded-ff-sm border border-ff-border bg-ff-input px-1.5 text-[11px] font-medium text-ff-ink ff-tabular-time focus:outline-none focus:ring-2 focus:ring-ff-focus-ring"
          >
            {PLAYBACK_SPEED_OPTIONS.map((rate) => (
              <option key={rate} value={rate}>
                {rate}x
              </option>
            ))}
          </select>

          <Tooltip content="Rewind 15s" side="top">
            <IconButton
              aria-label="Rewind 15 seconds"
              variant="ghost"
              size="sm"
              disabled={safeDuration <= 0}
              onClick={() => onSeek(Math.max(0, clampedCurrent - 15_000))}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <Tooltip content={isPlaying ? "Pause" : "Play"} side="top">
            <button
              type="button"
              aria-label={isPlaying ? "Pause playback" : "Play recording"}
              disabled={safeDuration <= 0}
              onClick={() => (isPlaying ? onPause() : onPlay())}
              className="ff-motion-control inline-flex h-9 w-9 items-center justify-center rounded-full bg-ff-brand text-white hover:bg-ff-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-ff-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </Tooltip>

          <Tooltip content="Forward 15s" side="top">
            <IconButton
              aria-label="Forward 15 seconds"
              variant="ghost"
              size="sm"
              disabled={safeDuration <= 0}
              onClick={() => onSeek(Math.min(safeDuration, clampedCurrent + 15_000))}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <span className="mx-0.5 h-4 w-px bg-ff-border" aria-hidden="true" />

          <DownloadExportPopover
            meeting={meeting}
            orderedSegments={orderedSegments}
          />
        </div>

        {/* Right: Honest Media Availability & Error Fallback Status */}
        <div className="hidden items-center gap-2 sm:flex">
          {mediaError ? (
            <div className="flex items-center gap-2">
              <Tooltip content={mediaError} side="top">
                <Badge variant="warning">Simulated fallback</Badge>
              </Tooltip>
              {playbackMode === "native" && onUseSimulatedFallback ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onUseSimulatedFallback}
                  className="h-6 px-2 text-[11px]"
                >
                  Use simulated
                </Button>
              ) : null}
            </div>
          ) : (
            <Badge variant="neutral">{statusLabel}</Badge>
          )}
        </div>
      </div>
    </footer>
  );
}
