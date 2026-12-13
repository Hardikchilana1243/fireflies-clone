"use client";

import * as React from "react";
import { Calendar, X } from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type ActionItem,
  type Participant,
} from "@/lib/api";
import {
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
  Input,
  Textarea,
  notify,
} from "@/components/ui";
import { useMeetingDetail, useMeetingsList } from "@/features/meetings/hooks/use-meetings";
import {
  useCreateActionItemMutation,
  useUpdateActionItemMutation,
} from "../hooks/use-action-items";

const MAX_DESCRIPTION_LENGTH = 2000;

export interface ActionItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  /** Provided when invoked from inside a specific Meeting Notepad. */
  fixedMeeting?: {
    id: number;
    title: string;
    participants: Participant[];
  };
  /** Required in `edit` mode. */
  initialTask?: ActionItem | null;
  /** Optional parent meeting title for display when editing from Task Manager. */
  initialMeetingTitle?: string;
}

/** Shared Fireflies-styled New/Edit Task dialog (`25-new-task-dialog.webp`) bounded strictly to SQLite `action_items`. */
export function ActionItemDialog({
  open,
  onOpenChange,
  mode,
  fixedMeeting,
  initialTask,
  initialMeetingTitle,
}: ActionItemDialogProps) {
  const createMutation = useCreateActionItemMutation();
  const updateMutation = useUpdateActionItemMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const isGlobalCreate = !fixedMeeting && mode === "create";
  const meetingsQuery = useMeetingsList(
    { page_size: 100, sort: "newest" },
    { enabled: open && isGlobalCreate }
  );

  // Determine active meetingId & initialize form draft safely whenever dialog opens/props change
  const defaultMeetingId =
    fixedMeeting?.id ??
    initialTask?.meeting_id ??
    meetingsQuery.data?.items[0]?.id ??
    0;

  const sessionKey = `${open}|${mode}|${fixedMeeting?.id ?? "global"}|${initialTask?.id ?? "new"}`;
  const [trackedKey, setTrackedKey] = React.useState(sessionKey);
  const [selectedMeetingId, setSelectedMeetingId] = React.useState<number>(defaultMeetingId);
  const [description, setDescription] = React.useState(initialTask?.description ?? "");
  const [isCompleted, setIsCompleted] = React.useState<boolean>(
    initialTask?.is_completed ?? false
  );
  const [dueDate, setDueDate] = React.useState<string>(initialTask?.due_date ?? "");
  const [assigneeId, setAssigneeId] = React.useState<number | null>(
    initialTask?.assignee_id ?? null
  );
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  if (trackedKey !== sessionKey) {
    setTrackedKey(sessionKey);
    setSelectedMeetingId(defaultMeetingId);
    setDescription(mode === "edit" && initialTask ? initialTask.description : "");
    setIsCompleted(mode === "edit" && initialTask ? initialTask.is_completed : false);
    setDueDate(mode === "edit" && initialTask ? (initialTask.due_date ?? "") : "");
    setAssigneeId(mode === "edit" && initialTask ? initialTask.assignee_id : null);
    setValidationError(null);
    setSubmitError(null);
  }

  // If global meetings list loads after dialog opens and no meeting selected yet, default cleanly
  const resolvedMeetingId =
    selectedMeetingId > 0
      ? selectedMeetingId
      : (meetingsQuery.data?.items[0]?.id ?? 0);

  // Fetch participants for the selected parent meeting when not already passed via fixedMeeting
  const activeDetailQuery = useMeetingDetail(
    open && !fixedMeeting && resolvedMeetingId > 0 ? resolvedMeetingId : null
  );

  const availableParticipants: Participant[] = fixedMeeting
    ? fixedMeeting.participants
    : (activeDetailQuery.data?.participants ?? []);

  const parentMeetingTitle = fixedMeeting
    ? fixedMeeting.title
    : initialMeetingTitle ??
      activeDetailQuery.data?.title ??
      meetingsQuery.data?.items.find((m) => m.id === resolvedMeetingId)?.title ??
      (resolvedMeetingId > 0 ? `Meeting #${resolvedMeetingId}` : "");

  const handleMeetingSelectChange = (nextMeetingId: number) => {
    setSelectedMeetingId(nextMeetingId);
    // Reset assignee when parent meeting changes so participants never leak across meetings
    setAssigneeId(null);
    setValidationError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setValidationError("Task description is required.");
      return;
    }
    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      setValidationError(
        `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters.`
      );
      return;
    }

    const nextDueDate = dueDate.trim() ? dueDate.trim() : null;

    if (mode === "create") {
      if (resolvedMeetingId <= 0) {
        setValidationError("Select a parent meeting for this action item.");
        return;
      }
      try {
        await createMutation.mutateAsync({
          meetingId: resolvedMeetingId,
          payload: {
            description: trimmedDescription,
            assignee_id: assigneeId,
            due_date: nextDueDate,
          },
        });
        notify.success("Action item created");
        onOpenChange(false);
      } catch (err) {
        const message = getUserFriendlyErrorMessage(err);
        setSubmitError(message);
        notify.error("Could not create action item", { description: message });
      }
      return;
    }

    if (!initialTask) return;
    try {
      await updateMutation.mutateAsync({
        actionItemId: initialTask.id,
        payload: {
          description: trimmedDescription,
          assignee_id: assigneeId,
          due_date: nextDueDate,
          is_completed: isCompleted,
        },
      });
      notify.success("Action item updated");
      onOpenChange(false);
    } catch (err) {
      const message = getUserFriendlyErrorMessage(err);
      setSubmitError(message);
      notify.error("Could not update action item", { description: message });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
    >
      <DialogContent size="sm">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>{mode === "create" ? "New task" : "Edit task"}</DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Create a persisted action item assigned to a participant of its parent meeting."
                : "Update task details, completion status, due date, or meeting participant assignee."}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-3.5">
            {/* Parent Meeting Selector (required in Task Manager New Task; fixed otherwise) */}
            {isGlobalCreate ? (
              <div>
                <FieldLabel htmlFor="task-dialog-meeting" required>
                  Meeting
                </FieldLabel>
                <select
                  id="task-dialog-meeting"
                  value={resolvedMeetingId || ""}
                  disabled={isSubmitting || meetingsQuery.isPending}
                  onChange={(e) => handleMeetingSelectChange(Number(e.target.value))}
                  className="mt-1.5 h-[var(--ff-input-height)] w-full rounded-ff-sm border border-ff-border bg-ff-input px-3 ff-nav-label text-ff-heading focus:border-ff-border-active focus:outline-none focus:ring-2 focus:ring-ff-focus-ring/25"
                >
                  {meetingsQuery.isPending ? (
                    <option value="">Loading meetings...</option>
                  ) : meetingsQuery.data?.items.length ? (
                    meetingsQuery.data.items.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))
                  ) : (
                    <option value="">No meetings available</option>
                  )}
                </select>
              </div>
            ) : (
              <div>
                <FieldLabel htmlFor="task-dialog-meeting-readonly">Meeting</FieldLabel>
                <Input
                  id="task-dialog-meeting-readonly"
                  value={parentMeetingTitle}
                  readOnly
                  disabled
                  className="mt-1.5 opacity-80"
                />
              </div>
            )}

            {/* Task Description (required, max 2000 chars) */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="task-dialog-description" required>
                  Description
                </FieldLabel>
                <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
                  {description.trim().length}/{MAX_DESCRIPTION_LENGTH}
                </span>
              </div>
              <Textarea
                id="task-dialog-description"
                rows={3}
                value={description}
                disabled={isSubmitting}
                maxLength={MAX_DESCRIPTION_LENGTH + 50}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Add action item description or follow-up"
                className="mt-1.5"
                autoFocus
              />
              <FieldError message={validationError} />
            </div>

            {/* Status (`To do` / `Done` — interactive on edit, explicit `To do` on create) & Due Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="task-dialog-status">Status</FieldLabel>
                {mode === "edit" ? (
                  <select
                    id="task-dialog-status"
                    value={isCompleted ? "done" : "todo"}
                    disabled={isSubmitting}
                    onChange={(e) => setIsCompleted(e.target.value === "done")}
                    className="mt-1.5 h-[var(--ff-input-height)] w-full rounded-ff-sm border border-ff-border bg-ff-input px-3 ff-nav-label text-ff-heading focus:border-ff-border-active focus:outline-none focus:ring-2 focus:ring-ff-focus-ring/25"
                  >
                    <option value="todo">To do</option>
                    <option value="done">Done</option>
                  </select>
                ) : (
                  <div
                    id="task-dialog-status"
                    className="mt-1.5 flex h-[var(--ff-input-height)] items-center gap-2 rounded-ff-sm border border-ff-border bg-ff-input px-3 ff-nav-label text-ff-heading"
                  >
                    <span
                      className="h-2 w-2 rounded-full bg-ff-brand"
                      aria-hidden="true"
                    />
                    <span>To do</span>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="task-dialog-due-date">Due date</FieldLabel>
                  {dueDate ? (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setDueDate("")}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-ff-ink-muted hover:text-ff-heading"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      Clear
                    </button>
                  ) : null}
                </div>
                <div className="relative mt-1.5 flex items-center">
                  <Calendar
                    className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ff-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="task-dialog-due-date"
                    type="date"
                    value={dueDate}
                    disabled={isSubmitting}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            {/* Assignee Selector (strictly participants of selected parent meeting) */}
            <div>
              <FieldLabel htmlFor="task-dialog-assignee">Assignee</FieldLabel>
              <select
                id="task-dialog-assignee"
                value={assigneeId !== null ? String(assigneeId) : ""}
                disabled={isSubmitting || (!fixedMeeting && activeDetailQuery.isPending)}
                onChange={(e) =>
                  setAssigneeId(e.target.value ? Number(e.target.value) : null)
                }
                className="mt-1.5 h-[var(--ff-input-height)] w-full rounded-ff-sm border border-ff-border bg-ff-input px-3 ff-nav-label text-ff-heading focus:border-ff-border-active focus:outline-none focus:ring-2 focus:ring-ff-focus-ring/25"
              >
                <option value="">Unassigned</option>
                {availableParticipants.map((participant) => (
                  <option key={participant.id} value={participant.id}>
                    {participant.name}
                    {participant.role ? ` · ${participant.role}` : ""}
                  </option>
                ))}
              </select>
            </div>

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
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={isSubmitting}
              disabled={
                isSubmitting || (isGlobalCreate && resolvedMeetingId <= 0)
              }
            >
              {mode === "create" ? "Create task" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
