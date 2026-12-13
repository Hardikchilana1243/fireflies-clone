"use client";

import * as React from "react";
import type { MediaType } from "@/lib/api";
import {
  clampPlaybackTimeMs,
  isSupportedPlaybackRate,
  validateMediaSource,
  type PlaybackMode,
  type PlaybackRate,
  type ValidatedMediaSource,
} from "../utils/transcript-sync";

export interface UseMeetingPlaybackOptions {
  meetingId: number | null;
  durationSeconds: number;
  mediaUrl: string | null | undefined;
  mediaType: MediaType | null | undefined;
}

export interface MeetingPlaybackController {
  currentTimeMs: number;
  durationMs: number;
  isPlaying: boolean;
  playbackRate: PlaybackRate;
  playbackMode: PlaybackMode;
  mediaError: string | null;
  validatedMedia: ValidatedMediaSource;
  mediaRef: React.RefObject<HTMLMediaElement | null>;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (targetMs: number) => void;
  skipBy: (deltaMs: number) => void;
  setPlaybackRate: (rate: PlaybackRate) => void;
  useSimulatedFallback: () => void;
}

/**
 * Single authoritative playback controller for the Meeting Notepad.
 *
 * Coordinates native HTML5 `<audio>`/`<video>` playback when a valid recording is
 * attached, and falls back to a drift-resistant `performance.now()` +
 * `requestAnimationFrame` simulated clock when no recording is present or loading fails.
 */
export function useMeetingPlayback({
  meetingId,
  durationSeconds,
  mediaUrl,
  mediaType,
}: UseMeetingPlaybackOptions): MeetingPlaybackController {
  const validatedMedia = React.useMemo(
    () => validateMediaSource(mediaUrl, mediaType),
    [mediaUrl, mediaType]
  );

  const baseDurationMs = React.useMemo(
    () =>
      Number.isFinite(durationSeconds)
        ? Math.max(0, Math.round(durationSeconds * 1000))
        : 0,
    [durationSeconds]
  );

  const [currentTimeMs, setCurrentTimeMs] = React.useState(0);
  const [nativeDurationMs, setNativeDurationMs] = React.useState<number | null>(
    null
  );
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [playbackRate, setPlaybackRateState] = React.useState<PlaybackRate>(1);
  const [nativeFallbackActive, setNativeFallbackActive] = React.useState(false);
  const [mediaError, setMediaError] = React.useState<string | null>(
    validatedMedia.reason
  );

  const mediaRef = React.useRef<HTMLMediaElement | null>(null);
  const currentTimeMsRef = React.useRef(0);
  const floatTimeMsRef = React.useRef(0);
  const playbackRateRef = React.useRef<PlaybackRate>(1);

  const durationMs = nativeDurationMs ?? baseDurationMs;
  const durationMsRef = React.useRef(durationMs);

  React.useEffect(() => {
    durationMsRef.current = durationMs;
  }, [durationMs]);

  React.useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  const playbackMode: PlaybackMode =
    validatedMedia.valid && !nativeFallbackActive ? "native" : "simulated";

  const meetingKey = `${meetingId ?? "none"}|${validatedMedia.url ?? ""}|${validatedMedia.reason ?? ""}`;
  const [trackedKey, setTrackedKey] = React.useState(meetingKey);
  if (trackedKey !== meetingKey) {
    setTrackedKey(meetingKey);
    setCurrentTimeMs(0);
    setNativeDurationMs(null);
    setIsPlaying(false);
    setNativeFallbackActive(false);
    setMediaError(validatedMedia.reason);
  }

  // Synchronize external DOM media element & refs when meeting or media source changes
  React.useEffect(() => {
    currentTimeMsRef.current = 0;
    floatTimeMsRef.current = 0;

    const el = mediaRef.current;
    if (el) {
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        // Ignore if element is not yet seekable
      }
    }
  }, [meetingKey]);

  // Simulated clock (`performance.now()` + `requestAnimationFrame`), never active in native mode
  React.useEffect(() => {
    if (playbackMode !== "simulated" || !isPlaying) {
      return;
    }

    const totalMs = durationMsRef.current;
    if (totalMs <= 0) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastTimestamp = performance.now();

    const step = (now: number) => {
      if (cancelled) return;

      const deltaMs = Math.max(0, now - lastTimestamp);
      lastTimestamp = now;

      const maxMs = durationMsRef.current;
      const nextFloat = Math.min(
        maxMs,
        floatTimeMsRef.current + deltaMs * playbackRateRef.current
      );
      floatTimeMsRef.current = nextFloat;

      const nextInt = clampPlaybackTimeMs(nextFloat, maxMs);
      if (nextInt !== currentTimeMsRef.current) {
        currentTimeMsRef.current = nextInt;
        setCurrentTimeMs(nextInt);
      }

      if (nextFloat >= maxMs) {
        currentTimeMsRef.current = maxMs;
        floatTimeMsRef.current = maxMs;
        setCurrentTimeMs(maxMs);
        setIsPlaying(false);
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [playbackMode, isPlaying]);

  // Native HTML5 media event synchronization (`playbackMode === "native"`)
  React.useEffect(() => {
    if (playbackMode !== "native") return;
    const el = mediaRef.current;
    if (!el) return;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        const elMs = Math.round(el.duration * 1000);
        setNativeDurationMs(elMs);
        durationMsRef.current = elMs;
        if (currentTimeMsRef.current > elMs) {
          currentTimeMsRef.current = elMs;
          floatTimeMsRef.current = elMs;
          setCurrentTimeMs(elMs);
        }
      }
      el.playbackRate = playbackRateRef.current;
    };

    const syncFromElement = () => {
      const nextMs = clampPlaybackTimeMs(
        el.currentTime * 1000,
        durationMsRef.current
      );
      floatTimeMsRef.current = nextMs;
      currentTimeMsRef.current = nextMs;
      setCurrentTimeMs(nextMs);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      const endMs = durationMsRef.current;
      floatTimeMsRef.current = endMs;
      currentTimeMsRef.current = endMs;
      setCurrentTimeMs(endMs);
      setIsPlaying(false);
    };

    const handleRateChange = () => {
      if (isSupportedPlaybackRate(el.playbackRate)) {
        playbackRateRef.current = el.playbackRate;
        setPlaybackRateState(el.playbackRate);
      }
    };

    const handleError = () => {
      setIsPlaying(false);
      setNativeFallbackActive(true);
      setMediaError(
        "Unable to load the attached recording. Switched to simulated playback fallback."
      );
    };

    el.addEventListener("loadedmetadata", handleLoadedMetadata);
    el.addEventListener("timeupdate", syncFromElement);
    el.addEventListener("seeking", syncFromElement);
    el.addEventListener("seeked", syncFromElement);
    el.addEventListener("play", handlePlay);
    el.addEventListener("pause", handlePause);
    el.addEventListener("ended", handleEnded);
    el.addEventListener("ratechange", handleRateChange);
    el.addEventListener("error", handleError);

    return () => {
      el.removeEventListener("loadedmetadata", handleLoadedMetadata);
      el.removeEventListener("timeupdate", syncFromElement);
      el.removeEventListener("seeking", syncFromElement);
      el.removeEventListener("seeked", syncFromElement);
      el.removeEventListener("play", handlePlay);
      el.removeEventListener("pause", handlePause);
      el.removeEventListener("ended", handleEnded);
      el.removeEventListener("ratechange", handleRateChange);
      el.removeEventListener("error", handleError);
    };
  }, [playbackMode, validatedMedia.url, baseDurationMs]);

  const seek = React.useCallback(
    (targetMs: number) => {
      const clamped = clampPlaybackTimeMs(targetMs, durationMsRef.current);
      floatTimeMsRef.current = clamped;
      currentTimeMsRef.current = clamped;
      setCurrentTimeMs(clamped);

      if (playbackMode === "native" && mediaRef.current) {
        try {
          mediaRef.current.currentTime = clamped / 1000;
        } catch {
          // Ignore seek errors before metadata loads
        }
      }
    },
    [playbackMode]
  );

  const play = React.useCallback(() => {
    const totalMs = durationMsRef.current;
    if (totalMs <= 0) {
      setIsPlaying(false);
      return;
    }

    if (currentTimeMsRef.current >= totalMs) {
      seek(0);
    }

    if (playbackMode === "native" && mediaRef.current) {
      const el = mediaRef.current;
      el.playbackRate = playbackRateRef.current;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err: unknown) => {
          const name =
            err && typeof err === "object" && "name" in err
              ? String((err as { name: unknown }).name)
              : "";
          if (name === "AbortError") return;
          setIsPlaying(false);
          setNativeFallbackActive(true);
          setMediaError(
            "Audio/video playback was blocked or failed. Switched to simulated playback."
          );
        });
      }
      return;
    }

    setIsPlaying(true);
  }, [playbackMode, seek]);

  const pause = React.useCallback(() => {
    if (playbackMode === "native" && mediaRef.current) {
      mediaRef.current.pause();
    }
    setIsPlaying(false);
  }, [playbackMode]);

  const togglePlay = React.useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, pause, play]);

  const skipBy = React.useCallback(
    (deltaMs: number) => {
      seek(currentTimeMsRef.current + deltaMs);
    },
    [seek]
  );

  const setPlaybackRate = React.useCallback(
    (rate: PlaybackRate) => {
      playbackRateRef.current = rate;
      setPlaybackRateState(rate);
      if (playbackMode === "native" && mediaRef.current) {
        mediaRef.current.playbackRate = rate;
      }
    },
    [playbackMode]
  );

  const useSimulatedFallback = React.useCallback(() => {
    if (mediaRef.current) {
      mediaRef.current.pause();
    }
    setIsPlaying(false);
    setNativeFallbackActive(true);
    setMediaError("Switched to simulated playback mode.");
  }, []);

  return {
    currentTimeMs,
    durationMs,
    isPlaying,
    playbackRate,
    playbackMode,
    mediaError,
    validatedMedia,
    mediaRef,
    play,
    pause,
    togglePlay,
    seek,
    skipBy,
    setPlaybackRate,
    useSimulatedFallback,
  };
}
