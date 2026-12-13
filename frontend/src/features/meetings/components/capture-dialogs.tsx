"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Info,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type MediaType,
  type ParticipantCreateRequest,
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
  notify,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { validateMediaSource } from "@/features/notepad/utils/transcript-sync";
import {
  useCreateMeetingMutation,
  useImportMeetingFileMutation,
  useImportMeetingTextMutation,
} from "../hooks/use-meeting-mutations";
import {
  formatByteSize,
  localDateTimeInputToUtcIso,
} from "../utils/datetime-local";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB backend limit

const EXAMPLE_TRANSCRIPT = `[00:01] Alex Morgan: Morning everyone, let's review the launch checklist.
[00:12] Sarah Chen: Backend API validation and SQLite migrations are complete.
[00:25] Alex Morgan: Action item: Sarah will share the QA sign-off summary by Friday.`;

function deriveTitleFromFilename(filename: string): string {
  return filename
    .replace(/\.(txt|vtt)$/i, "")
    .replace(/[_-]+/g, " ")
    .trim()
    .slice(0, 255);
}

function SharedDemoImportNotice() {
  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-ff-sm border border-ff-border bg-ff-surface px-3 py-2 text-[11px] leading-[1.45] text-ff-ink-secondary"
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ff-brand-ink" aria-hidden="true" />
      <span>
        Shared public demo workspace: imported content is saved to the shared SQLite database without tenant isolation. Do not upload confidential transcripts.
      </span>
    </div>
  );
}

/* ============================================================================
 * 1. Upload Transcript Dialog (.txt / .vtt -> POST /api/v1/meetings/import/file)
 * ========================================================================== */

export interface UploadTranscriptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionKey?: number;
  defaultDateLocal?: string;
}

export function UploadTranscriptDialog({
  open,
  onOpenChange,
  sessionKey = 0,
  defaultDateLocal = "",
}: UploadTranscriptDialogProps) {
  const router = useRouter();
  const importMutation = useImportMeetingFileMutation();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [trackedSession, setTrackedSession] = React.useState(sessionKey);
  const [file, setFile] = React.useState<File | null>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [meetingDateLocal, setMeetingDateLocal] = React.useState(defaultDateLocal);
  const [description, setDescription] = React.useState("");
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  if (trackedSession !== sessionKey) {
    setTrackedSession(sessionKey);
    setFile(null);
    setDragActive(false);
    setTitle("");
    setMeetingDateLocal(defaultDateLocal);
    setDescription("");
    setValidationError(null);
    setSubmitError(null);
  }

  const validateAndSelectFile = (candidate: File | null) => {
    setValidationError(null);
    setSubmitError(null);
    if (!candidate) return;

    const lowerName = candidate.name.toLowerCase();
    if (!lowerName.endsWith(".txt") && !lowerName.endsWith(".vtt")) {
      setValidationError(
        "Unsupported file format. Only UTF-8 .txt and .vtt transcript files are accepted."
      );
      return;
    }
    if (candidate.size === 0) {
      setValidationError("The selected transcript file is empty (0 bytes).");
      return;
    }
    if (candidate.size > MAX_UPLOAD_BYTES) {
      setValidationError(
        `File exceeds the 2 MB upload limit (${formatByteSize(candidate.size)}).`
      );
      return;
    }

    setFile(candidate);
    if (!title.trim()) {
      setTitle(deriveTitleFromFilename(candidate.name));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    if (!file) {
      setValidationError("Select a .txt or .vtt transcript file to upload.");
      return;
    }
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

    const formData = new FormData();
    formData.append("title", cleanTitle);
    formData.append("meeting_date", utcIso);
    if (description.trim()) {
      formData.append("description", description.trim());
    }
    formData.append("file", file);

    try {
      const created = await importMutation.mutateAsync(formData);
      notify.success("Transcript uploaded", {
        description: `Imported ${created.transcript_segments.length} turns and generated notes for "${created.title}".`,
      });
      onOpenChange(false);
      router.push(`/meetings/${created.id}`);
    } catch (err) {
      const msg = getUserFriendlyErrorMessage(err);
      setSubmitError(msg);
      notify.error("Transcript upload failed", { description: msg });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!importMutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent size="md" dismissDisabled={importMutation.isPending}>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle>Upload transcript</DialogTitle>
              <Badge variant="neutral">.txt / .vtt · max 2 MB</Badge>
            </div>
            <DialogDescription>
              Import a UTF-8 `.txt` or `.vtt` transcript file. Speakers, timestamps,
              duration, and local heuristic summary/topics/chapters are generated on import.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            <SharedDemoImportNotice />
            {/* Drag-and-Drop File Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!importMutation.isPending) setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (importMutation.isPending) return;
                validateAndSelectFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                "rounded-ff-md border border-dashed p-4 text-center transition-colors",
                dragActive
                  ? "border-ff-brand bg-ff-brand-tint/45"
                  : "border-ff-border-strong bg-ff-subcard"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.vtt,text/plain,text/vtt"
                disabled={importMutation.isPending}
                onChange={(e) => {
                  validateAndSelectFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
                aria-label="Choose transcript file"
                className="sr-only"
              />

              {file ? (
                <div className="flex items-center justify-between gap-3 text-left">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ff-sm bg-ff-brand-tint text-ff-brand-ink">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ff-heading">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-ff-ink-muted ff-tabular-time">
                        {formatByteSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={importMutation.isPending}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Replace
                    </Button>
                    <IconButton
                      aria-label="Remove selected file"
                      variant="ghost"
                      size="sm"
                      disabled={importMutation.isPending}
                      onClick={() => setFile(null)}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <Upload
                    className="mx-auto h-6 w-6 text-ff-brand-ink"
                    aria-hidden="true"
                  />
                  <p className="text-[13px] font-medium text-ff-heading">
                    Drop a `.txt` or `.vtt` transcript file here
                  </p>
                  <p className="text-[11px] text-ff-ink-muted">
                    Supports `[MM:SS] Speaker: text`, `Speaker: text`, or WebVTT cues (UTF-8, up to 2 MB). Speech-to-text from raw audio is a placeholder.
                  </p>
                  <div className="pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={importMutation.isPending}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Browse files
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="upload-meeting-title" required>
                  Meeting title
                </FieldLabel>
                <Input
                  id="upload-meeting-title"
                  value={title}
                  maxLength={255}
                  disabled={importMutation.isPending}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="e.g. Sprint Planning Review"
                  className="mt-1.5"
                />
              </div>

              <div>
                <FieldLabel htmlFor="upload-meeting-date" required>
                  Meeting date &amp; time
                </FieldLabel>
                <Input
                  id="upload-meeting-date"
                  type="datetime-local"
                  value={meetingDateLocal}
                  disabled={importMutation.isPending}
                  onChange={(e) => setMeetingDateLocal(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="upload-meeting-desc">Description</FieldLabel>
              <Textarea
                id="upload-meeting-desc"
                rows={2}
                value={description}
                disabled={importMutation.isPending}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional meeting context or agenda"
                className="mt-1.5"
              />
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
              disabled={importMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={importMutation.isPending}
              disabled={importMutation.isPending}
            >
              Upload &amp; create meeting
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * 2. Paste Transcript Dialog -> POST /api/v1/meetings/import/text
 * ========================================================================== */

export interface PasteTranscriptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionKey?: number;
  defaultDateLocal?: string;
}

export function PasteTranscriptDialog({
  open,
  onOpenChange,
  sessionKey = 0,
  defaultDateLocal = "",
}: PasteTranscriptDialogProps) {
  const router = useRouter();
  const importTextMutation = useImportMeetingTextMutation();

  const [trackedSession, setTrackedSession] = React.useState(sessionKey);
  const [title, setTitle] = React.useState("");
  const [meetingDateLocal, setMeetingDateLocal] = React.useState(defaultDateLocal);
  const [description, setDescription] = React.useState("");
  const [transcriptText, setTranscriptText] = React.useState("");
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  if (trackedSession !== sessionKey) {
    setTrackedSession(sessionKey);
    setTitle("");
    setMeetingDateLocal(defaultDateLocal);
    setDescription("");
    setTranscriptText("");
    setValidationError(null);
    setSubmitError(null);
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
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
    if (!transcriptText.trim()) {
      setValidationError("Paste transcript text before creating the meeting.");
      return;
    }

    try {
      const created = await importTextMutation.mutateAsync({
        title: cleanTitle,
        description: description.trim() || null,
        meeting_date: utcIso,
        transcript_text: transcriptText,
      });
      notify.success("Transcript imported", {
        description: `Created "${created.title}" with ${created.transcript_segments.length} transcript turns.`,
      });
      onOpenChange(false);
      router.push(`/meetings/${created.id}`);
    } catch (err) {
      const msg = getUserFriendlyErrorMessage(err);
      setSubmitError(msg);
      notify.error("Could not import pasted transcript", { description: msg });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!importTextMutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent size="lg" dismissDisabled={importTextMutation.isPending}>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>Paste transcript</DialogTitle>
            <DialogDescription>
              Paste formatted speaker lines or WebVTT captions. Speakers, timestamps,
              duration, summary, topics, chapters, and action items are extracted on the server.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="max-h-[65vh] space-y-3.5 overflow-y-auto pr-1">
            <SharedDemoImportNotice />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="paste-meeting-title" required>
                  Meeting title
                </FieldLabel>
                <Input
                  id="paste-meeting-title"
                  value={title}
                  maxLength={255}
                  disabled={importTextMutation.isPending}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="e.g. Architecture Alignment Sync"
                  className="mt-1.5"
                />
              </div>

              <div>
                <FieldLabel htmlFor="paste-meeting-date" required>
                  Meeting date &amp; time
                </FieldLabel>
                <Input
                  id="paste-meeting-date"
                  type="datetime-local"
                  value={meetingDateLocal}
                  disabled={importTextMutation.isPending}
                  onChange={(e) => setMeetingDateLocal(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="paste-meeting-desc">Description</FieldLabel>
              <Input
                id="paste-meeting-desc"
                value={description}
                disabled={importTextMutation.isPending}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional summary context"
                className="mt-1.5"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel htmlFor="paste-transcript-text" required>
                  Transcript text
                </FieldLabel>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
                    {transcriptText.length.toLocaleString()} chars
                  </span>
                  <button
                    type="button"
                    disabled={importTextMutation.isPending}
                    onClick={() => {
                      setTranscriptText(EXAMPLE_TRANSCRIPT);
                      if (!title.trim()) setTitle("Launch Checklist Sync");
                      setValidationError(null);
                    }}
                    className="text-[11px] font-medium text-ff-brand-ink hover:underline"
                  >
                    Insert example format
                  </button>
                </div>
              </div>

              <Textarea
                id="paste-transcript-text"
                rows={8}
                value={transcriptText}
                disabled={importTextMutation.isPending}
                onChange={(e) => {
                  setTranscriptText(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={EXAMPLE_TRANSCRIPT}
                className="mt-1.5 font-mono text-[12px]"
              />

              <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-ff-ink-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Supported formats: <code className="text-ff-ink">[00:12] Speaker: text</code>,{" "}
                  <code className="text-ff-ink">00:12 - Speaker: text</code>,{" "}
                  <code className="text-ff-ink">Speaker: text</code>, or <code className="text-ff-ink">WEBVTT</code>.
                </span>
              </div>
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
              disabled={importTextMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={importTextMutation.isPending}
              disabled={importTextMutation.isPending}
            >
              Create meeting
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * 3. Create Manual Meeting Dialog -> POST /api/v1/meetings
 * ========================================================================== */

interface ParticipantDraftRow {
  key: number;
  name: string;
  role: string;
  email: string;
}

export interface CreateManualMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionKey?: number;
  defaultDateLocal?: string;
}

export function CreateManualMeetingDialog({
  open,
  onOpenChange,
  sessionKey = 0,
  defaultDateLocal = "",
}: CreateManualMeetingDialogProps) {
  const router = useRouter();
  const createMutation = useCreateMeetingMutation();
  const nextRowKeyRef = React.useRef(2);

  const [trackedSession, setTrackedSession] = React.useState(sessionKey);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [meetingDateLocal, setMeetingDateLocal] = React.useState(defaultDateLocal);
  const [durationSeconds, setDurationSeconds] = React.useState("300");
  const [mediaUrl, setMediaUrl] = React.useState("");
  const [mediaType, setMediaType] = React.useState<MediaType>("audio");
  const [participants, setParticipants] = React.useState<ParticipantDraftRow[]>([
    { key: 1, name: "", role: "", email: "" },
  ]);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  if (trackedSession !== sessionKey) {
    setTrackedSession(sessionKey);
    setTitle("");
    setDescription("");
    setMeetingDateLocal(defaultDateLocal);
    setDurationSeconds("300");
    setMediaUrl("");
    setMediaType("audio");
    setParticipants([{ key: 1, name: "", role: "", email: "" }]);
    setValidationError(null);
    setSubmitError(null);
  }

  const handleAddParticipantRow = () => {
    const key = nextRowKeyRef.current++;
    setParticipants((prev) => [...prev, { key, name: "", role: "", email: "" }]);
  };

  const handleRemoveParticipantRow = (key: number) => {
    setParticipants((prev) =>
      prev.length <= 1 ? [{ key, name: "", role: "", email: "" }] : prev.filter((r) => r.key !== key)
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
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

    const cleanMediaUrl = mediaUrl.trim();
    if (cleanMediaUrl) {
      const checked = validateMediaSource(cleanMediaUrl, mediaType);
      if (!checked.valid) {
        setValidationError(
          checked.reason ?? "Media URL must start with /, http://, or https://."
        );
        return;
      }
    }

    const cleanParticipants: ParticipantCreateRequest[] = [];
    for (const row of participants) {
      const hasAny = row.name.trim() || row.role.trim() || row.email.trim();
      if (!hasAny) continue;
      if (!row.name.trim()) {
        setValidationError("Every added participant row requires a display name.");
        return;
      }
      cleanParticipants.push({
        name: row.name.trim(),
        role: row.role.trim() || null,
        email: row.email.trim() || null,
      });
    }

    try {
      const created = await createMutation.mutateAsync({
        title: cleanTitle,
        description: description.trim() || null,
        meeting_date: utcIso,
        duration_seconds: parsedDuration,
        media_url: cleanMediaUrl || null,
        media_type: cleanMediaUrl ? mediaType : null,
        participants: cleanParticipants,
      });
      notify.success("Meeting created", {
        description: `Created "${created.title}". Add transcript turns or tasks anytime inside Notepad.`,
      });
      onOpenChange(false);
      router.push(`/meetings/${created.id}`);
    } catch (err) {
      const msg = getUserFriendlyErrorMessage(err);
      setSubmitError(msg);
      notify.error("Could not create meeting", { description: msg });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!createMutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent size="lg" dismissDisabled={createMutation.isPending}>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>Create manual meeting</DialogTitle>
            <DialogDescription>
              Create an empty meeting record with metadata and participants, then add
              transcript turns or action items in the Notepad.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="manual-meeting-title" required>
                  Meeting title
                </FieldLabel>
                <Input
                  id="manual-meeting-title"
                  value={title}
                  maxLength={255}
                  disabled={createMutation.isPending}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="e.g. Design Review Follow-up"
                  className="mt-1.5"
                />
              </div>

              <div>
                <FieldLabel htmlFor="manual-meeting-date" required>
                  Meeting date &amp; time
                </FieldLabel>
                <Input
                  id="manual-meeting-date"
                  type="datetime-local"
                  value={meetingDateLocal}
                  disabled={createMutation.isPending}
                  onChange={(e) => setMeetingDateLocal(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
              <div>
                <FieldLabel htmlFor="manual-meeting-desc">Description</FieldLabel>
                <Input
                  id="manual-meeting-desc"
                  value={description}
                  disabled={createMutation.isPending}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional agenda or meeting goal"
                  className="mt-1.5"
                />
              </div>

              <div>
                <FieldLabel htmlFor="manual-meeting-duration">
                  Duration (seconds)
                </FieldLabel>
                <Input
                  id="manual-meeting-duration"
                  type="number"
                  min={0}
                  step={1}
                  value={durationSeconds}
                  disabled={createMutation.isPending}
                  onChange={(e) => setDurationSeconds(e.target.value)}
                  className="mt-1.5 ff-tabular-time"
                />
              </div>
            </div>

            {/* Optional Media Attachment Metadata */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
              <div>
                <FieldLabel htmlFor="manual-meeting-media-url">
                  Recording URL (optional)
                </FieldLabel>
                <Input
                  id="manual-meeting-media-url"
                  value={mediaUrl}
                  disabled={createMutation.isPending}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://... or /audio/sample.mp3 (leave blank for simulated playback)"
                  className="mt-1.5"
                />
              </div>
              <div>
                <FieldLabel htmlFor="manual-meeting-media-type">Media type</FieldLabel>
                <select
                  id="manual-meeting-media-type"
                  value={mediaType}
                  disabled={createMutation.isPending || !mediaUrl.trim()}
                  onChange={(e) => setMediaType(e.target.value as MediaType)}
                  className="mt-1.5 h-[var(--ff-input-height)] w-full rounded-ff-sm border border-ff-border bg-ff-input px-3 ff-nav-label text-ff-heading disabled:opacity-50"
                >
                  <option value="audio">Audio</option>
                  <option value="video">Video</option>
                </select>
              </div>
            </div>

            {/* Dynamic Participants List */}
            <div className="space-y-2 border-t border-ff-border-subtle pt-3">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel>Participants</FieldLabel>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leadingIcon={<Plus className="h-3.5 w-3.5" />}
                  disabled={createMutation.isPending}
                  onClick={handleAddParticipantRow}
                  className="h-7 text-[11px]"
                >
                  Add participant
                </Button>
              </div>

              <div className="space-y-2">
                {participants.map((row, idx) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-1 gap-2 rounded-ff-sm border border-ff-border bg-ff-subcard p-2.5 sm:grid-cols-[1fr_1fr_1fr_auto]"
                  >
                    <Input
                      aria-label={`Participant ${idx + 1} name`}
                      value={row.name}
                      disabled={createMutation.isPending}
                      onChange={(e) =>
                        setParticipants((prev) =>
                          prev.map((p) =>
                            p.key === row.key ? { ...p, name: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Name *"
                    />
                    <Input
                      aria-label={`Participant ${idx + 1} role`}
                      value={row.role}
                      disabled={createMutation.isPending}
                      onChange={(e) =>
                        setParticipants((prev) =>
                          prev.map((p) =>
                            p.key === row.key ? { ...p, role: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Role (optional)"
                    />
                    <Input
                      aria-label={`Participant ${idx + 1} email`}
                      type="email"
                      value={row.email}
                      disabled={createMutation.isPending}
                      onChange={(e) =>
                        setParticipants((prev) =>
                          prev.map((p) =>
                            p.key === row.key ? { ...p, email: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Email (optional)"
                    />
                    <IconButton
                      aria-label={`Remove participant ${idx + 1}`}
                      variant="ghost"
                      size="sm"
                      disabled={createMutation.isPending}
                      onClick={() => handleRemoveParticipantRow(row.key)}
                      className="text-ff-ink-muted hover:text-ff-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                ))}
              </div>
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
              disabled={createMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={createMutation.isPending}
              disabled={createMutation.isPending}
            >
              Create meeting
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
