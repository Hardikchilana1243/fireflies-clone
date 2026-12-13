"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { getUserFriendlyErrorMessage, isApiClientError } from "@/lib/api";
import { Button, ErrorState, notify } from "@/components/ui";
import { MeetingDetailsDrawer } from "@/features/meetings/components/meeting-details-drawer";
import { useMeetingDetail } from "@/features/meetings/hooks/use-meetings";
import { cn } from "@/lib/cn";
import { parseMeetingId, formatTimestampMs } from "../utils/format-timestamp";
import type {
  NotepadExpandMode,
  NotepadToolId,
  SummarySectionId,
} from "../utils/safe-notes";
import { MediaPlayer } from "./media-player";
import { NotepadHeader } from "./notepad-header";
import { NotepadLoadingState } from "./notepad-loading-state";
import { NotepadToolDrawer } from "./notepad-tool-drawer";
import { NotepadToolRail } from "./notepad-tool-rail";
import { SummaryPanel } from "./summary-panel";
import { TranscriptPanel } from "./transcript-panel";

export interface MeetingNotepadProps {
  rawMeetingId: string;
}

/** Standalone database-backed Fireflies Meeting Notepad (`/meetings/[meetingId]`). */
export function MeetingNotepad({ rawMeetingId }: MeetingNotepadProps) {
  const meetingId = parseMeetingId(rawMeetingId);
  const { data: meeting, isPending, isFetching, isError, error, refetch } =
    useMeetingDetail(meetingId);

  const [activeTool, setActiveTool] = React.useState<NotepadToolId | null>(null);
  const [summaryTab, setSummaryTab] = React.useState<"notes" | "chapters">("notes");
  const [expandMode, setExpandMode] = React.useState<NotepadExpandMode>("split");
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [jumpTarget, setJumpTarget] = React.useState<{
    sectionId: SummarySectionId;
    token: number;
  } | null>(null);

  // Controlled Phase 14 MediaPlayer foundation state (live timer & sync activate in Phase 15)
  const [playbackRate, setPlaybackRate] = React.useState(1);

  const handlePhase15Notice = React.useCallback((actionLabel: string, timeMs?: number) => {
    const atLabel = timeMs !== undefined ? ` (${formatTimestampMs(timeMs)})` : "";
    notify.info(`${actionLabel}${atLabel} activates in Phase 15`, {
      description:
        "Phase 14 prepares the controlled player and timestamp interfaces; live playback & transcript sync arrive in Phase 15.",
    });
  }, []);

  if (meetingId === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ff-surface px-4 text-ff-ink">
        <div className="max-w-md rounded-ff-md border border-ff-border bg-ff-subcard p-6 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-ff-danger" aria-hidden="true" />
          <h1 className="mt-3 ff-heading-section">Invalid meeting ID</h1>
          <p className="mt-1.5 ff-meta">
            &ldquo;{rawMeetingId}&rdquo; is not a valid numeric meeting identifier.
          </p>
          <div className="mt-5">
            <Link href="/meetings">
              <Button
                variant="primary"
                size="sm"
                leadingIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              >
                Return to Meetings Library
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isPending) {
    return <NotepadLoadingState />;
  }

  if (isError || !meeting) {
    const isNotFound = isApiClientError(error) && error.status === 404;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ff-surface px-4 text-ff-ink">
        <div className="w-full max-w-md space-y-4">
          <ErrorState
            title={isNotFound ? "Meeting not found" : "Unable to load meeting"}
            message={
              isNotFound
                ? `Meeting #${meetingId} does not exist or may have been deleted.`
                : getUserFriendlyErrorMessage(error)
            }
            retrying={isFetching}
            onRetry={isNotFound ? undefined : () => refetch()}
          />
          <div className="flex justify-center">
            <Link href="/meetings">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              >
                Return to Meetings Library
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleToggleTool = (tool: NotepadToolId) => {
    setActiveTool((prev) => (prev === tool ? null : tool));
  };

  const handleJumpToSection = (sectionId: SummarySectionId) => {
    if (expandMode === "transcript") {
      setExpandMode("split");
    }
    setSummaryTab(sectionId === "section-chapters" ? "chapters" : "notes");
    setJumpTarget({ sectionId, token: Date.now() });
  };

  const durationMs = Math.max(0, meeting.duration_seconds * 1000);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ff-surface text-ff-ink">
      <NotepadHeader
        meeting={meeting}
        onOpenDetails={() => setDetailsOpen(true)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <NotepadToolRail activeTool={activeTool} onSelectTool={handleToggleTool} />

        {activeTool ? (
          <div className="hidden h-full shrink-0 md:flex">
            <NotepadToolDrawer
              activeTool={activeTool}
              meeting={meeting}
              onClose={() => setActiveTool(null)}
              onJumpToSection={handleJumpToSection}
            />
          </div>
        ) : null}

        {/* Two-Panel Summary / Transcript Split (`58% / 42%` default on desktop) */}
        <main
          data-expand-mode={expandMode}
          className={cn(
            "min-h-0 min-w-0 flex-1 overflow-hidden",
            expandMode === "split"
              ? "grid grid-cols-1 lg:grid-cols-[minmax(360px,58fr)_minmax(320px,42fr)]"
              : "flex flex-col"
          )}
        >
          {expandMode !== "transcript" ? (
            <div
              className={cn(
                "min-h-0 min-w-0 overflow-hidden",
                expandMode === "split"
                  ? "h-1/2 border-b border-ff-border lg:h-full lg:border-b-0 lg:border-r"
                  : "flex-1"
              )}
            >
              <SummaryPanel
                meeting={meeting}
                activeTab={summaryTab}
                onActiveTabChange={setSummaryTab}
                isExpanded={expandMode === "summary"}
                onToggleExpand={() =>
                  setExpandMode((prev) => (prev === "summary" ? "split" : "summary"))
                }
                onSeek={(startMs) => handlePhase15Notice("Chapter seek", startMs)}
                jumpTarget={jumpTarget}
              />
            </div>
          ) : null}

          {expandMode !== "summary" ? (
            <div
              className={cn(
                "min-h-0 min-w-0 overflow-hidden",
                expandMode === "split" ? "h-1/2 lg:h-full" : "flex-1"
              )}
            >
              <TranscriptPanel
                segments={meeting.transcript_segments}
                isExpanded={expandMode === "transcript"}
                onToggleExpand={() =>
                  setExpandMode((prev) =>
                    prev === "transcript" ? "split" : "transcript"
                  )
                }
                onSeek={(startMs) => handlePhase15Notice("Transcript seek", startMs)}
              />
            </div>
          ) : null}
        </main>
      </div>

      {/* Mobile tool drawer overlay when opened below md */}
      {activeTool ? (
        <div
          className="fixed inset-0 z-30 flex md:hidden"
          style={{ backgroundColor: "var(--ff-backdrop)" }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setActiveTool(null);
          }}
        >
          <NotepadToolDrawer
            activeTool={activeTool}
            meeting={meeting}
            onClose={() => setActiveTool(null)}
            onJumpToSection={(sectionId) => {
              handleJumpToSection(sectionId);
              setActiveTool(null);
            }}
          />
        </div>
      ) : null}

      <MediaPlayer
        currentTimeMs={0}
        durationMs={durationMs}
        isPlaying={false}
        playbackRate={playbackRate}
        hasMedia={Boolean(meeting.media_url)}
        mediaType={meeting.media_type}
        onSeek={(timeMs) => handlePhase15Notice("Player seek", timeMs)}
        onPlay={() => handlePhase15Notice("Media playback")}
        onPause={() => handlePhase15Notice("Pause")}
        onPlaybackRateChange={(rate) => {
          setPlaybackRate(rate);
          handlePhase15Notice(`Speed ${rate}x`);
        }}
      />

      <MeetingDetailsDrawer
        selectedMeeting={detailsOpen ? meeting : null}
        onClose={() => setDetailsOpen(false)}
      />
    </div>
  );
}
