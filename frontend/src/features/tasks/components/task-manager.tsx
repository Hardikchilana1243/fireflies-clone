"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UserX,
} from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type ActionItemFeedItem,
} from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  IconButton,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  notify,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatSourceLabel } from "@/features/meetings/utils/format-meeting";
import {
  useActionItemFeed,
  useDeleteActionItemMutation,
  useUpdateActionItemMutation,
} from "../hooks/use-action-items";
import {
  groupActionItemFeed,
  type TaskGroupByOption,
} from "../utils/group-tasks";
import { ActionItemDialog } from "./action-item-dialog";

const GROUP_OPTIONS: readonly TaskGroupByOption[] = [
  "Created date",
  "Due date",
  "Status",
  "Source",
];

/** Database-backed cross-meeting Fireflies Task Manager (`/tasks`) aligned with `05-task-manager.webp` & `26-task-grouping.webp`. */
export function TaskManager() {
  const [tab, setTab] = React.useState<"mine" | "all">("all");
  const [groupBy, setGroupBy] = React.useState<TaskGroupByOption>("Created date");
  const [page, setPage] = React.useState(1);

  const [dialogState, setDialogState] = React.useState<{
    open: boolean;
    mode: "create" | "edit";
    task: ActionItemFeedItem | null;
  }>({ open: false, mode: "create", task: null });

  const [deleteTarget, setDeleteTarget] = React.useState<ActionItemFeedItem | null>(
    null
  );
  const [pendingToggleIds, setPendingToggleIds] = React.useState<Set<number>>(
    () => new Set()
  );

  const feedQuery = useActionItemFeed(
    { status: "all", page, page_size: 100 },
    { enabled: tab === "all" }
  );

  const updateMutation = useUpdateActionItemMutation();
  const deleteMutation = useDeleteActionItemMutation();

  const items = React.useMemo(
    () => feedQuery.data?.items ?? [],
    [feedQuery.data?.items]
  );
  const total = feedQuery.data?.total ?? 0;
  const totalPages = feedQuery.data?.total_pages ?? 1;

  const todayKey = React.useSyncExternalStore(
    () => () => {},
    () => new Date().toISOString().slice(0, 10),
    () => ""
  );

  const groupedTasks = React.useMemo(
    () => groupActionItemFeed(items, groupBy, todayKey),
    [items, groupBy, todayKey]
  );

  const handleToggleComplete = async (item: ActionItemFeedItem) => {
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
        meetingId: deleteTarget.meeting_id,
      });
      notify.success("Action item deleted");
      setDeleteTarget(null);
    } catch (err) {
      notify.error("Could not delete action item", {
        description: getUserFriendlyErrorMessage(err),
      });
    }
  };

  const handleExternalPlaceholder = (featureName: string, description: string) => {
    notify.info(`${featureName} is a permitted placeholder`, { description });
  };

  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col px-4 py-7 lg:px-8">
      {/* Top centered Task Manager badge matching `05-task-manager.webp` */}
      <div className="mb-6 flex items-center justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-ff-border bg-ff-subcard px-3.5 py-1.5">
          <ListChecks className="h-4 w-4 text-ff-brand-ink" aria-hidden="true" />
          <span className="text-[13px] font-medium text-ff-heading">Task Manager</span>
          {tab === "all" && !feedQuery.isPending && !feedQuery.isError ? (
            <Badge variant="neutral" data-testid="tasks-total-count">
              {total} {total === 1 ? "task" : "tasks"}
            </Badge>
          ) : null}
        </div>
      </div>

      {/* Controls Strip (`My Tasks | All Tasks`, `Group by`, `+ New task`) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "mine" | "all")}>
          <TabsList variant="segmented" aria-label="Task scope">
            <TabsTrigger value="mine" variant="segmented">
              My Tasks
            </TabsTrigger>
            <TabsTrigger value="all" variant="segmented">
              All Tasks
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="sm"
                aria-label={`Group by ${groupBy}`}
                trailingIcon={<ChevronDown className="h-3.5 w-3.5 text-ff-ink-muted" />}
              >
                <span className="mr-1 text-ff-ink-muted">Group by</span>
                {groupBy}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {GROUP_OPTIONS.map((option) => (
                <DropdownMenuItem
                  key={option}
                  selected={groupBy === option}
                  onSelect={() => setGroupBy(option)}
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() =>
              setDialogState({ open: true, mode: "create", task: null })
            }
          >
            New task
          </Button>
        </div>
      </div>

      {/* Work Apps Integration Strip matching `05-task-manager.webp` (explicit placeholder) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-ff-md border border-ff-border bg-ff-subcard px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-violet-400/80" />
          </div>
          <p className="text-[12px] text-ff-ink-secondary">
            Automatically send all your tasks to your work apps.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            handleExternalPlaceholder(
              "Work app integrations",
              "Connecting Asana, Jira, Linear, or ClickUp is an allowed placeholder outside SQLite persistence."
            )
          }
          className="text-[12px] font-medium text-ff-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring rounded-ff-xs px-1"
        >
          Connect
        </button>
      </div>

      {/* Main Content Area */}
      <div className="mt-5 flex-1">
        {tab === "mine" ? (
          <div
            data-testid="my-tasks-unavailable"
            className="rounded-ff-md border border-ff-border bg-ff-subcard p-6 text-center"
          >
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-ff-border bg-ff-surface text-ff-ink-muted">
              <UserX className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 ff-heading-section">
              My Tasks requires user authentication
            </h2>
            <p className="mx-auto mt-1.5 max-w-lg text-[13px] leading-[1.5] text-ff-ink-secondary">
              This demo runs in single-workspace mode without user accounts or
              cross-meeting user identity mapping — participants belong strictly to
              each parent meeting rather than sharing a global user ID. Switch to{" "}
              <strong className="font-medium text-ff-heading">All Tasks</strong>{" "}
              to inspect, assign, edit, and complete persisted action items across
              every meeting.
            </p>
            <div className="mt-4">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setTab("all")}
              >
                View All Tasks
              </Button>
            </div>
          </div>
        ) : feedQuery.isPending ? (
          <div className="space-y-3" aria-label="Loading tasks">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 rounded-ff-sm border border-ff-border bg-ff-subcard p-3.5"
              >
                <Skeleton className="h-4 w-4 rounded-ff-xs" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : feedQuery.isError ? (
          <ErrorState
            title="Unable to load tasks"
            message={getUserFriendlyErrorMessage(feedQuery.error)}
            retrying={feedQuery.isFetching}
            onRetry={() => void feedQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="h-5 w-5" />}
            title="No action items yet"
            description="Create a task linked to any meeting or add action items directly from a Meeting Notepad."
            action={
              <Button
                variant="primary"
                size="sm"
                leadingIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() =>
                  setDialogState({ open: true, mode: "create", task: null })
                }
              >
                New task
              </Button>
            }
          />
        ) : (
          <div className="space-y-6" data-testid="tasks-grouped-feed">
            {groupedTasks.map((group) => (
              <section key={group.key} aria-label={group.label}>
                <div className="mb-2.5 flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-ff-brand"
                    aria-hidden="true"
                  />
                  <h2 className="text-[13px] font-semibold text-ff-heading">
                    {group.label}
                  </h2>
                  <span className="text-[12px] text-ff-ink-muted ff-tabular-time">
                    {group.items.length}
                  </span>
                </div>

                <ul className="space-y-2">
                  {group.items.map((item) => {
                    const isToggling = pendingToggleIds.has(item.id);
                    const isOverdue =
                      Boolean(item.due_date) &&
                      !item.is_completed &&
                      (item.due_date as string) < todayKey;

                    return (
                      <li
                        key={item.id}
                        data-feed-task-id={item.id}
                        data-completed={item.is_completed ? "true" : "false"}
                        className="group flex items-start gap-3 rounded-ff-sm border border-ff-border bg-ff-subcard px-3.5 py-3 transition-colors hover:border-ff-border-strong"
                      >
                        <div className="mt-0.5 shrink-0">
                          <Checkbox
                            checked={item.is_completed}
                            disabled={isToggling}
                            onCheckedChange={() => void handleToggleComplete(item)}
                            aria-label={
                              item.is_completed
                                ? `Reopen task: ${item.description}`
                                : `Complete task: ${item.description}`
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

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-ff-ink-muted">
                            {item.assignee ? (
                              <span className="inline-flex items-center gap-1.5 text-ff-ink-secondary">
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
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 ff-tabular-time",
                                  isOverdue && "font-medium text-ff-warning"
                                )}
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                <span>Due {item.due_date}</span>
                              </span>
                            ) : null}

                            <Badge
                              variant={item.is_completed ? "success" : "neutral"}
                              className="text-[10px]"
                            >
                              {item.is_completed ? "Done" : "To do"}
                            </Badge>

                            <Link
                              href={`/meetings/${item.meeting_id}`}
                              className="inline-flex items-center gap-1 font-medium text-ff-link hover:underline"
                            >
                              <span className="truncate max-w-[220px]">
                                {item.meeting_title}
                              </span>
                              <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </Link>

                            <span className="text-[10px] text-ff-ink-muted">
                              {formatSourceLabel(item.meeting_source)}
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
                                setDialogState({
                                  open: true,
                                  mode: "edit",
                                  task: item,
                                })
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
              </section>
            ))}

            {/* Pagination when feed exceeds 100 items */}
            {totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-ff-border pt-4">
                <span className="text-[12px] text-ff-ink-muted ff-tabular-time">
                  Page {page} of {totalPages} ({total} total tasks)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1 || feedQuery.isFetching}
                    leadingIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages || feedQuery.isFetching}
                    trailingIcon={<ChevronRight className="h-3.5 w-3.5" />}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Bottom AI Task Composer Placeholder matching `05-task-manager.webp` */}
      <div className="mt-8 border-t border-ff-border-subtle pt-4">
        <div className="mb-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              handleExternalPlaceholder(
                "AI daily task planner",
                "Natural-language task planning is an optional AI placeholder; use + New task to create persisted tasks."
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-ff-border bg-ff-subcard px-3 py-1 text-[11px] font-medium text-ff-ink hover:bg-ff-hover"
          >
            <Sparkles className="h-3 w-3 text-ff-brand-ink" aria-hidden="true" />
            Plan my day
          </button>
          <button
            type="button"
            onClick={() =>
              handleExternalPlaceholder(
                "AI to-do generator",
                "Natural-language task extraction is a placeholder here; use + New task to persist structured action items."
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-ff-border bg-ff-subcard px-3 py-1 text-[11px] font-medium text-ff-ink hover:bg-ff-hover"
          >
            Add my to-dos for today
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-ff-md border border-ff-border bg-ff-composer px-3 py-2">
          <input
            type="text"
            readOnly
            aria-label="Ask about your tasks placeholder"
            value=""
            placeholder="Ask about your tasks or add a new one (AI assistant placeholder)"
            onClick={() =>
              handleExternalPlaceholder(
                "Task AI assistant",
                "Use + New task above to create persisted database action items."
              )
            }
            className="min-w-0 flex-1 cursor-pointer bg-transparent text-[13px] text-ff-ink placeholder:text-ff-ink-muted focus:outline-none"
          />
          <IconButton
            aria-label="Send task prompt placeholder"
            variant="ghost"
            size="sm"
            onClick={() =>
              handleExternalPlaceholder(
                "Task AI assistant",
                "Use + New task above to create persisted database action items."
              )
            }
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      {/* Shared New / Edit Task Dialog */}
      <ActionItemDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((prev) => ({ ...prev, open }))}
        mode={dialogState.mode}
        initialTask={dialogState.task}
        initialMeetingTitle={dialogState.task?.meeting_title}
      />

      {/* Delete Task Confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
        title="Delete action item?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.description}" permanently from "${deleteTarget.meeting_title}"?`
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
