"use client";

import * as React from "react";
import { Calendar, Pencil, Plus, Trash2 } from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type ActionItem,
  type Participant,
} from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  IconButton,
  Tooltip,
  notify,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { ActionItemDialog } from "@/features/tasks/components/action-item-dialog";
import {
  useDeleteActionItemMutation,
  useUpdateActionItemMutation,
} from "@/features/tasks/hooks/use-action-items";

export interface ActionItemsSectionProps {
  meetingId: number;
  meetingTitle: string;
  participants: Participant[];
  actionItems: ActionItem[];
}

/** Database-backed Action Items CRUD section inside Meeting Notepad (`description`, `assignee`, `is_completed`, `due_date`). */
export function ActionItemsSection({
  meetingId,
  meetingTitle,
  participants,
  actionItems,
}: ActionItemsSectionProps) {
  const completedCount = actionItems.filter((item) => item.is_completed).length;

  const updateMutation = useUpdateActionItemMutation();
  const deleteMutation = useDeleteActionItemMutation();

  const [pendingToggleIds, setPendingToggleIds] = React.useState<Set<number>>(
    () => new Set()
  );
  const [dialogState, setDialogState] = React.useState<{
    open: boolean;
    mode: "create" | "edit";
    task: ActionItem | null;
  }>({ open: false, mode: "create", task: null });

  const [deleteTarget, setDeleteTarget] = React.useState<ActionItem | null>(null);

  const handleToggleComplete = async (item: ActionItem) => {
    if (pendingToggleIds.has(item.id)) return;
    setPendingToggleIds((prev) => new Set(prev).add(item.id));
    try {
      const updated = await updateMutation.mutateAsync({
        actionItemId: item.id,
        payload: { is_completed: !item.is_completed },
      });
      notify.success(updated.is_completed ? "Marked task as Done" : "Reopened task");
    } catch (err) {
      notify.error("Failed to update task status", {
        description: getUserFriendlyErrorMessage(err),
      });
    } finally {
      setPendingToggleIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync({
        actionItemId: deleteTarget.id,
        meetingId,
      });
      notify.success("Action item deleted");
      setDeleteTarget(null);
    } catch (err) {
      notify.error("Could not delete action item", {
        description: getUserFriendlyErrorMessage(err),
      });
    }
  };

  return (
    <div className="space-y-3" data-testid="notepad-action-items">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="ff-meta ff-tabular-time">
            {completedCount} of {actionItems.length} completed
          </span>
          <Badge variant="neutral">
            {actionItems.length - completedCount} To do
          </Badge>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={() =>
            setDialogState({ open: true, mode: "create", task: null })
          }
          className="h-7 text-[11px]"
        >
          Add task
        </Button>
      </div>

      {actionItems.length === 0 ? (
        <div className="rounded-ff-sm border border-dashed border-ff-border bg-ff-subcard px-4 py-5 text-center">
          <p className="ff-meta">No action items recorded for this meeting.</p>
          <div className="mt-3">
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() =>
                setDialogState({ open: true, mode: "create", task: null })
              }
            >
              Add first task
            </Button>
          </div>
        </div>
      ) : (
        <ul className="space-y-2">
          {actionItems.map((item) => {
            const isToggling = pendingToggleIds.has(item.id);
            return (
              <li
                key={item.id}
                data-task-id={item.id}
                data-completed={item.is_completed ? "true" : "false"}
                className="group flex items-start gap-2.5 rounded-ff-sm border border-ff-border bg-ff-subcard px-3 py-2.5 transition-colors hover:border-ff-border-strong"
              >
                <div className="mt-0.5 shrink-0">
                  <Checkbox
                    checked={item.is_completed}
                    disabled={isToggling}
                    onCheckedChange={() => void handleToggleComplete(item)}
                    aria-label={
                      item.is_completed
                        ? `Reopen action item: ${item.description}`
                        : `Complete action item: ${item.description}`
                    }
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-[13px] leading-[1.45]",
                      item.is_completed
                        ? "text-ff-ink-muted line-through"
                        : "text-ff-ink"
                    )}
                  >
                    {item.description}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-ff-ink-muted">
                    {item.assignee ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Avatar
                          name={item.assignee.name}
                          color={item.assignee.avatar_color}
                          shape="circle"
                          size="sm"
                          className="h-4 w-4 text-[8px]"
                        />
                        <span>{item.assignee.name}</span>
                      </span>
                    ) : (
                      <span>Unassigned</span>
                    )}

                    {item.due_date ? (
                      <span className="inline-flex items-center gap-1 ff-tabular-time">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>Due {item.due_date}</span>
                      </span>
                    ) : null}

                    <span className="text-[10px] font-medium">
                      {item.is_completed ? "Done" : "To do"}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                  <Tooltip content="Edit task" side="top">
                    <IconButton
                      aria-label={`Edit task ${item.description}`}
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7"
                      onClick={() =>
                        setDialogState({ open: true, mode: "edit", task: item })
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconButton>
                  </Tooltip>

                  <Tooltip content="Delete task" side="top">
                    <IconButton
                      aria-label={`Delete task ${item.description}`}
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 text-ff-ink-muted hover:text-ff-danger"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconButton>
                  </Tooltip>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ActionItemDialog
        open={dialogState.open}
        onOpenChange={(open) =>
          setDialogState((prev) => ({ ...prev, open }))
        }
        mode={dialogState.mode}
        fixedMeeting={{
          id: meetingId,
          title: meetingTitle,
          participants,
        }}
        initialTask={dialogState.task}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
        title="Delete action item?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.description}" permanently from this meeting?`
            : ""
        }
        confirmLabel="Delete task"
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
