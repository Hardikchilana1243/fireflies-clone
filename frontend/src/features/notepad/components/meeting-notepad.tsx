"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { getUserFriendlyErrorMessage, isApiClientError } from "@/lib/api";
import { Button, ConfirmDialog, ErrorState, notify } from "@/components/ui";
import { DeleteMeetingDialog } from "@/features/meetings/components/delete-meeting-dialog";
import { EditMeetingDialog } from "@/features/meetings/components/edit-meeting-dialog";
import { MeetingDetailsDrawer } from "@/features/meetings/components/meeting-details-drawer";
import { useMeetingDetail } from "@/features/meetings/hooks/use-meetings";
import { useRegenerateIntelligenceMutation } from "@/features/tasks/hooks/use-action-items";
import { cn } from "@/lib/cn";
import { useMeetingPlayback } from "../hooks/use-meeting-playback";
import { parseMeetingId, readLastMeetingsUrl } from "../utils/format-timestamp";
import type {
  NotepadExpandMode,
  NotepadToolId,
  SummarySectionId,
} from "../utils/safe-notes";
import {
  findActiveTranscriptSegmentId,
  sortTranscriptSegments,
} from "../utils/transcript-sync";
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
  const searchParams = useSearchParams();
  const rawTimestampParam = searchParams.get("t");
  const initialSearchQuery = searchParams.get("q")?.trim() || null;
  const initialTimestampMs = React.useMemo(() => {
    if (!rawTimestampParam) return null;
    const trimmed = rawTimestampParam.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
  }, [rawTimestampParam]);
  const appliedDeepLinkKeyRef = React.useRef<string | null>(null);

  const meetingId = parseMeetingId(rawMeetingId);
  const [deletedMeetingId, setDeletedMeetingId] = React.useState<number | null>(null);
  const isDeleted = meetingId !== null && deletedMeetingId === meetingId;
  const { data: meeting, isPending, isFetching, isError, error, refetch } =
    useMeetingDetail(isDeleted ? null : meetingId);

  const [activeTool, setActiveTool] = React.useState<NotepadToolId | null>(null);
  const [summaryTab, setSummaryTab] = React.useState<"notes" | "chapters">("notes");
  const [expandMode, setExpandMode] = React.useState<NotepadExpandMode>("split");
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [editMeetingOpen, setEditMeetingOpen] = React.useState(false);
  const [deleteMeetingOpen, setDeleteMeetingOpen] = React.useState(false);
  const [regenerateOpen, setRegenerateOpen] = React.useState(false);
  const [isEditingSummary, setIsEditingSummary] = React.useState(false);
  const [jumpTarget, setJumpTarget] = React.useState<{
    sectionId: SummarySectionId;
    token: number;
  } | null>(null);

  const regenerateMutation = useRegenerateIntelligenceMutation(meetingId ?? 0);

  const handleConfirmRegenerate = async () => {
    if (!meetingId || isEditingSummary || regenerateMutation.isPending) return;
    try {
      await regenerateMutation.mutateAsync({
        confirm_overwrite: true,
        include_new_action_items: false,
      });
      setRegenerateOpen(false);
      notify.success("Summary, topics, and chapters regenerated", {
        description:
          "Generated locally from transcript using the deterministic heuristic engine; existing action items preserved.",
      });
    } catch (err) {
      notify.error("Could not regenerate summary", {
        description: getUserFriendlyErrorMessage(err),
      });
    }
  };

  const playback = useMeetingPlayback({
    meetingId: meeting?.id ?? null,
    durationSeconds: meeting?.duration_seconds ?? 0,
    mediaUrl: meeting?.media_url,
    mediaType: meeting?.media_type,
  });

  React.useEffect(() => {
    if (!meeting || meeting.id !== meetingId || initialTimestampMs === null) {
      return;
    }
    const key = `${meeting.id}:${initialTimestampMs}:${initialSearchQuery ?? ""}`;
    if (appliedDeepLinkKeyRef.current === key) {
      return;
    }
    appliedDeepLinkKeyRef.current = key;
    playback.seek(initialTimestampMs);
  }, [initialSearchQuery, initialTimestampMs, meeting, meetingId, playback]);

  const orderedSegments = React.useMemo(
    () => sortTranscriptSegments(meeting?.transcript_segments ?? []),
    [meeting?.transcript_segments]
  );

  const activeSegmentId = React.useMemo(
    () => findActiveTranscriptSegmentId(orderedSegments, playback.currentTimeMs),
    [orderedSegments, playback.currentTimeMs]
  );

  const handleSearchResultPlay = React.useCallback(
    (startMs: number) => {
      playback.seek(startMs);
      if (!playback.isPlaying) {
        playback.play();
      }
    },
    [playback]
  );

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

  if (isDeleted) {
    return <NotepadLoadingState />;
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

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ff-surface text-ff-ink">
      <NotepadHeader
        meeting={meeting}
        onOpenDetails={() => setDetailsOpen(true)}
        onEditMeeting={() => setEditMeetingOpen(true)}
        onDeleteMeeting={() => setDeleteMeetingOpen(true)}
        onRequestRegenerate={() => {
          if (!isEditingSummary) setRegenerateOpen(true);
        }}
        isSummaryMutationBusy={isEditingSummary || regenerateMutation.isPending}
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
              ? "grid grid-cols-1 grid-rows-2 lg:grid-cols-[minmax(360px,58fr)_minmax(320px,42fr)] lg:grid-rows-1"
              : "flex flex-col"
          )}
        >
          {expandMode !== "transcript" ? (
            <div
              className={cn(
                "min-h-0 min-w-0 overflow-hidden",
                expandMode === "split"
                  ? "h-full border-b border-ff-border lg:border-b-0 lg:border-r"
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
                onSeek={playback.seek}
                jumpTarget={jumpTarget}
                onRequestRegenerate={() => {
                  if (!isEditingSummary) setRegenerateOpen(true);
                }}
                isRegenerating={regenerateMutation.isPending}
                onEditingStateChange={setIsEditingSummary}
              />
            </div>
          ) : null}

          {expandMode !== "summary" ? (
            <div
              className={cn(
                "min-h-0 min-w-0 overflow-hidden",
                expandMode === "split" ? "h-full" : "flex-1"
              )}
            >
              <TranscriptPanel
                meetingId={meeting.id}
                durationSeconds={meeting.duration_seconds}
                participants={meeting.participants}
                segments={orderedSegments}
                activeSegmentId={activeSegmentId}
                initialSearchQuery={initialSearchQuery}
                isExpanded={expandMode === "transcript"}
                onToggleExpand={() =>
                  setExpandMode((prev) =>
                    prev === "transcript" ? "split" : "transcript"
                  )
                }
                onSeek={playback.seek}
                onSeekAndPlay={handleSearchResultPlay}
                onPausePlayback={playback.pause}
                onOpenEditMeeting={() => setEditMeetingOpen(true)}
                onRequestRegenerate={() => {
                  if (!isEditingSummary) setRegenerateOpen(true);
                }}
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
        meeting={meeting}
        orderedSegments={orderedSegments}
        currentTimeMs={playback.currentTimeMs}
        durationMs={playback.durationMs}
        isPlaying={playback.isPlaying}
        playbackRate={playback.playbackRate}
        playbackMode={playback.playbackMode}
        validatedMedia={playback.validatedMedia}
        mediaError={playback.mediaError}
        mediaRef={playback.mediaRef}
        onSeek={playback.seek}
        onPlay={playback.play}
        onPause={playback.pause}
        onPlaybackRateChange={playback.setPlaybackRate}
        onUseSimulatedFallback={playback.useSimulatedFallback}
      />

      <MeetingDetailsDrawer
        selectedMeeting={detailsOpen ? meeting : null}
        onClose={() => setDetailsOpen(false)}
        onEditMeeting={() => setEditMeetingOpen(true)}
      />

      <EditMeetingDialog
        open={editMeetingOpen}
        onOpenChange={setEditMeetingOpen}
        meeting={meeting}
      />

      <DeleteMeetingDialog
        open={deleteMeetingOpen}
        onOpenChange={setDeleteMeetingOpen}
        meeting={meeting}
        redirectTo={readLastMeetingsUrl()}
        onDeleted={(id) => setDeletedMeetingId(id)}
      />

      <ConfirmDialog
        open={regenerateOpen}
        onOpenChange={(open) => {
          if (!open && !regenerateMutation.isPending) setRegenerateOpen(false);
        }}
        title="Regenerate summary, topics, and chapters?"
        description={
          meeting.transcript_segments.length === 0
            ? "This meeting has no transcript segments yet. Local heuristic regeneration requires at least one transcript segment."
            : "This runs the local deterministic heuristic engine over the persisted transcript and replaces your existing summary overview, notes, key topics, and chapters (including manual edits). All existing action items, assignees, completion states, and due dates will be preserved."
        }
        confirmLabel="Regenerate"
        cancelLabel="Cancel"
        loading={regenerateMutation.isPending}
        onConfirm={() => void handleConfirmRegenerate()}
      />
    </div>
  );
}
