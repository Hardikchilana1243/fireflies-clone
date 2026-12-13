"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { getUserFriendlyErrorMessage } from "@/lib/api";
import { ConfirmDialog, notify } from "@/components/ui";
import { useDeleteMeetingMutation } from "../hooks/use-meeting-mutations";

export interface DeleteMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting: { id: number; title: string } | null;
  /** Optional route to navigate to after confirmed deletion (used inside `/meetings/[meetingId]`). */
  redirectTo?: string;
  onDeleted?: (deletedMeetingId: number) => void;
}

/** Destructive confirmation dialog calling `DELETE /api/v1/meetings/{id}` and cleaning dependent caches. */
export function DeleteMeetingDialog({
  open,
  onOpenChange,
  meeting,
  redirectTo,
  onDeleted,
}: DeleteMeetingDialogProps) {
  const router = useRouter();
  const deleteMutation = useDeleteMeetingMutation();

  const handleConfirm = async () => {
    if (!meeting || deleteMutation.isPending) return;
    const deletedId = meeting.id;
    const deletedTitle = meeting.title;
    try {
      await deleteMutation.mutateAsync(deletedId);
      onOpenChange(false);
      notify.success("Meeting deleted", {
        description: `"${deletedTitle}" and its transcript, summary, participants, chapters, topics, and tasks were removed.`,
      });
      onDeleted?.(deletedId);
      if (redirectTo) {
        router.push(redirectTo);
      }
    } catch (err) {
      notify.error("Could not delete meeting", {
        description: getUserFriendlyErrorMessage(err),
      });
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!deleteMutation.isPending) onOpenChange(next);
      }}
      title={meeting ? `Delete "${meeting.title}"?` : "Delete meeting?"}
      description="This permanently deletes the meeting from SQLite and cascade-removes its transcript segments, summary, participants, key topics, chapters, and action items. This cannot be undone."
      confirmLabel="Delete meeting"
      cancelLabel="Cancel"
      variant="destructive"
      loading={deleteMutation.isPending}
      onConfirm={() => void handleConfirm()}
    />
  );
}
