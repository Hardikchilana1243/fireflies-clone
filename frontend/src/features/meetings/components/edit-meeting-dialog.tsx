"use client";

import * as React from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type MeetingDetail,
  type MeetingListItem,
  type Participant,
  type ParticipantUpdateRequest,
} from "@/lib/api";
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FieldError,
  FieldLabel,
  IconButton,
  Input,
  Textarea,
  Tooltip,
  notify,
} from "@/components/ui";
import { useMeetingDetail } from "../hooks/use-meetings";
import { useUpdateMeetingMutation } from "../hooks/use-meeting-mutations";
import {
  isoToLocalDateTimeInput,
  localDateTimeInputToUtcIso,
} from "../utils/datetime-local";

interface EditableParticipantRow {
  rowKey: string;
  id: number | null;
  name: string;
  role: string;
  email: string;
}

export interface EditMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting: MeetingListItem | MeetingDetail | null;
}

function buildRowsFromParticipants(
  participants: Participant[]
): EditableParticipantRow[] {
  return participants.map((p) => ({
    rowKey: `existing-${p.id}`,
    id: p.id,
    name: p.name,
    role: p.role ?? "",
    email: p.email ?? "",
  }));
}

/** Dialog for editing meeting metadata and synchronized participants via `PATCH /api/v1/meetings/{id}`. */
export function EditMeetingDialog({
  open,
  onOpenChange,
  meeting,
}: EditMeetingDialogProps) {
  const updateMutation = useUpdateMeetingMutation();
  const nextNewKeyRef = React.useRef(1);

  const hasFullDetail = Boolean(
    meeting && "transcript_segments" in meeting && Array.isArray(meeting.transcript_segments)
  );
  const detailQuery = useMeetingDetail(
    open && meeting && !hasFullDetail ? meeting.id : null
  );

  const resolvedDetail: MeetingDetail | null = hasFullDetail
    ? (meeting as MeetingDetail)
    : (detailQuery.data ?? null);

  const transcriptSpeakerIds = React.useMemo(() => {
    const ids = new Set<number>();
    if (resolvedDetail?.transcript_segments) {
      for (const seg of resolvedDetail.transcript_segments) {
        ids.add(seg.participant_id);
      }
    }
    return ids;
  }, [resolvedDetail]);

  const actionItemAssigneeIds = React.useMemo(() => {
    const ids = new Set<number>();
    if (resolvedDetail?.action_items) {
      for (const item of resolvedDetail.action_items) {
        if (item.assignee_id !== null) ids.add(item.assignee_id);
      }
    }
    return ids;
  }, [resolvedDetail]);

  const maxSegmentEndSeconds = React.useMemo(() => {
    if (!resolvedDetail?.transcript_segments?.length) return 0;
    const maxEndMs = resolvedDetail.transcript_segments.reduce(
      (max, seg) => Math.max(max, seg.end_ms),
      0
    );
    return Math.ceil(maxEndMs / 1000);
  }, [resolvedDetail]);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [meetingDateLocal, setMeetingDateLocal] = React.useState("");
  const [durationSeconds, setDurationSeconds] = React.useState("0");
  const [participantRows, setParticipantRows] = React.useState<EditableParticipantRow[]>([]);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const initKey = open && meeting ? `${meeting.id}|${meeting.updated_at}` : "closed";
  const [trackedInitKey, setTrackedInitKey] = React.useState(initKey);
  if (trackedInitKey !== initKey) {
    setTrackedInitKey(initKey);
    if (open && meeting) {
      setTitle(meeting.title);
      setDescription(meeting.description ?? "");
      setMeetingDateLocal(isoToLocalDateTimeInput(meeting.meeting_date));
      setDurationSeconds(String(meeting.duration_seconds));
      setParticipantRows(buildRowsFromParticipants(meeting.participants));
      setValidationError(null);
      setSubmitError(null);
    }
  }

  const handleAddParticipant = () => {
    const key = `new-${nextNewKeyRef.current++}`;
    setParticipantRows((prev) => [
      ...prev,
      { rowKey: key, id: null, name: "", role: "", email: "" },
    ]);
  };

  const handleRemoveParticipant = (row: EditableParticipantRow) => {
    if (row.id !== null && transcriptSpeakerIds.has(row.id)) {
      setValidationError(
        `Cannot remove "${row.name}" because they are referenced by transcript segments.`
      );
      return;
    }
    setValidationError(null);
    setParticipantRows((prev) => prev.filter((item) => item.rowKey !== row.rowKey));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!meeting) return;

    setValidationError(null);
    setSubmitError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setValidationError("Meeting title is required.");
      return;
    }
    if (cleanTitle.length > 255) {
      setValidationError("Meeting title must be at most 255 characters.");
      return;
    }

    const utcIso = localDateTimeInputToUtcIso(meetingDateLocal);
    if (!utcIso) {
      setValidationError("Enter a valid meeting date and time.");
      return;
    }

    const parsedDuration = Number(durationSeconds);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 0) {
      setValidationError("Duration must be a whole number of seconds (>= 0).");
      return;
    }

    const participantsPayload: ParticipantUpdateRequest[] = [];
    for (const row of participantRows) {
      const hasAny = row.name.trim() || row.role.trim() || row.email.trim();
      if (!hasAny && row.id === null) {
        continue;
      }
      if (!row.name.trim()) {
        setValidationError("Every participant row requires a non-empty name.");
        return;
      }
      participantsPayload.push({
        ...(row.id !== null ? { id: row.id } : {}),
        name: row.name.trim(),
        role: row.role.trim() || null,
        email: row.email.trim() || null,
      });
    }

    try {
      await updateMutation.mutateAsync({
        meetingId: meeting.id,
        payload: {
          title: cleanTitle,
          description: description.trim() || null,
          meeting_date: utcIso,
          duration_seconds: parsedDuration,
          participants: participantsPayload,
        },
      });
      notify.success("Meeting updated", {
        description: `Saved metadata and ${participantsPayload.length} participants for "${cleanTitle}".`,
      });
      onOpenChange(false);
    } catch (err) {
      const msg = getUserFriendlyErrorMessage(err);
      setSubmitError(msg);
      notify.error("Could not update meeting", { description: msg });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!updateMutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent size="lg" dismissDisabled={updateMutation.isPending}>
        <form onSubmit={handleSubmit} noValidate data-testid="edit-meeting-form">
          <DialogHeader>
            <DialogTitle>Edit meeting &amp; participants</DialogTitle>
            <DialogDescription>
              Update meeting metadata and synchronize participants. Existing participant IDs
              stay preserved for transcript attribution and task assignments.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="edit-meeting-title" required>
                  Meeting title
                </FieldLabel>
                <Input
                  id="edit-meeting-title"
                  value={title}
                  maxLength={255}
                  disabled={updateMutation.isPending}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  className="mt-1.5"
                />
              </div>

              <div>
                <FieldLabel htmlFor="edit-meeting-date" required>
                  Meeting date &amp; time
                </FieldLabel>
                <Input
                  id="edit-meeting-date"
                  type="datetime-local"
                  value={meetingDateLocal}
                  disabled={updateMutation.isPending}
                  onChange={(e) => setMeetingDateLocal(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_160px]">
              <div>
                <FieldLabel htmlFor="edit-meeting-desc">Description</FieldLabel>
                <Textarea
                  id="edit-meeting-desc"
                  rows={2}
                  value={description}
                  disabled={updateMutation.isPending}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional meeting notes or context"
                  className="mt-1.5"
                />
              </div>

              <div>
                <FieldLabel htmlFor="edit-meeting-duration">
                  Duration (seconds)
                </FieldLabel>
                <Input
                  id="edit-meeting-duration"
                  type="number"
                  min={0}
                  step={1}
                  value={durationSeconds}
                  disabled={updateMutation.isPending}
                  onChange={(e) => setDurationSeconds(e.target.value)}
                  className="mt-1.5 ff-tabular-time"
                />
                {maxSegmentEndSeconds > 0 ? (
                  <p className="mt-1 text-[10px] text-ff-ink-muted ff-tabular-time">
                    Min for segments: {maxSegmentEndSeconds}s
                  </p>
                ) : null}
              </div>
            </div>

            {/* Participants Management Preserving IDs */}
            <div className="space-y-2 border-t border-ff-border-subtle pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <FieldLabel>Participants ({participantRows.length})</FieldLabel>
                  <p className="text-[11px] text-ff-ink-muted">
                    Speakers referenced in transcript segments cannot be removed; unused or task-only participants can be removed safely (tasks unassign).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leadingIcon={<Plus className="h-3.5 w-3.5" />}
                  disabled={updateMutation.isPending}
                  onClick={handleAddParticipant}
                  className="h-7 text-[11px]"
                >
                  Add participant
                </Button>
              </div>

              {participantRows.length === 0 ? (
                <p className="rounded-ff-sm border border-dashed border-ff-border px-3 py-3 text-center ff-meta">
                  No participants recorded. Click Add participant to include speakers or assignees.
                </p>
              ) : (
                <div className="space-y-2">
                  {participantRows.map((row, idx) => {
                    const isTranscriptSpeaker =
                      row.id !== null && transcriptSpeakerIds.has(row.id);
                    const hasTaskAssignments =
                      row.id !== null && actionItemAssigneeIds.has(row.id);

                    return (
                      <div
                        key={row.rowKey}
                        data-participant-row-id={row.id ?? "new"}
                        className="space-y-1.5 rounded-ff-sm border border-ff-border bg-ff-subcard p-2.5"
                      >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                          <Input
                            aria-label={`Participant ${idx + 1} name`}
                            value={row.name}
                            disabled={updateMutation.isPending}
                            onChange={(e) =>
                              setParticipantRows((prev) =>
                                prev.map((p) =>
                                  p.rowKey === row.rowKey
                                    ? { ...p, name: e.target.value }
                                    : p
                                )
                              )
                            }
                            placeholder="Name *"
                          />
                          <Input
                            aria-label={`Participant ${idx + 1} role`}
                            value={row.role}
                            disabled={updateMutation.isPending}
                            onChange={(e) =>
                              setParticipantRows((prev) =>
                                prev.map((p) =>
                                  p.rowKey === row.rowKey
                                    ? { ...p, role: e.target.value }
                                    : p
                                )
                              )
                            }
                            placeholder="Role"
                          />
                          <Input
                            aria-label={`Participant ${idx + 1} email`}
                            type="email"
                            value={row.email}
                            disabled={updateMutation.isPending}
                            onChange={(e) =>
                              setParticipantRows((prev) =>
                                prev.map((p) =>
                                  p.rowKey === row.rowKey
                                    ? { ...p, email: e.target.value }
                                    : p
                                )
                              )
                            }
                            placeholder="Email"
                          />
                          {isTranscriptSpeaker ? (
                            <Tooltip
                              content="Cannot remove speaker referenced in transcript segments"
                              side="top"
                            >
                              <IconButton
                                aria-label={`Speaker ${row.name} locked by transcript`}
                                variant="ghost"
                                size="sm"
                                disabled
                                className="text-ff-ink-muted"
                              >
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Tooltip
                              content={
                                hasTaskAssignments
                                  ? "Remove participant (assigned tasks will be unassigned)"
                                  : "Remove participant"
                              }
                              side="top"
                            >
                              <IconButton
                                aria-label={`Remove participant ${row.name || idx + 1}`}
                                variant="ghost"
                                size="sm"
                                disabled={updateMutation.isPending}
                                onClick={() => handleRemoveParticipant(row)}
                                className="text-ff-ink-muted hover:text-ff-danger"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </div>

                        {isTranscriptSpeaker || hasTaskAssignments ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isTranscriptSpeaker ? (
                              <Badge variant="neutral" className="text-[10px]">
                                Transcript speaker
                              </Badge>
                            ) : null}
                            {hasTaskAssignments ? (
                              <Badge variant="neutral" className="text-[10px]">
                                Has assigned tasks
                              </Badge>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <FieldError message={validationError} />

            {submitError ? (
              <div
                role="alert"
                className="rounded-ff-sm border border-ff-danger/35 bg-ff-danger-tint px-3 py-2 text-[12px] text-ff-danger"
              >
                {submitError}
              </div>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={updateMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={updateMutation.isPending}
              disabled={updateMutation.isPending}
            >
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
