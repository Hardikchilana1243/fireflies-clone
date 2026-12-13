"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, ChevronDown, ListChecks, Plus } from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  FieldLabel,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  notify,
} from "@/components/ui";

/** Phase 17 Task Manager preview styled after `05-task-manager.webp`, `25-new-task-dialog.webp`, and `26-task-grouping.webp`. */
export default function TasksPage() {
  const [tab, setTab] = React.useState<"mine" | "all">("mine");
  const [groupBy, setGroupBy] = React.useState<"Created date" | "Due date" | "Meeting">(
    "Created date"
  );
  const [dialogOpen, setDialogOpen] = React.useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8">
      {/* Header badge matching `05-task-manager.webp` */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-ff-border bg-ff-subcard px-3 py-1">
          <ListChecks className="h-4 w-4 text-ff-brand-ink" aria-hidden="true" />
          <span className="text-[13px] font-medium text-ff-heading">Task Manager</span>
        </div>
        <Badge variant="neutral">Phase 17 Pending</Badge>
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
                trailingIcon={<ChevronDown className="h-3.5 w-3.5 text-ff-ink-muted" />}
              >
                <span className="text-ff-ink-muted mr-1">Group by</span>
                {groupBy}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {(["Created date", "Due date", "Meeting"] as const).map((option) => (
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
            onClick={() => setDialogOpen(true)}
          >
            New task
          </Button>
        </div>
      </div>

      {/* Phase 17 Boundary & Live Meeting Link Notice */}
      <div className="mt-6 rounded-ff-md border border-ff-border bg-ff-subcard p-6">
        <h2 className="ff-heading-section">Cross-Meeting Action Items Workspace</h2>
        <p className="mt-2 ff-body text-ff-ink-secondary">
          Live action item queries (<code className="text-[12px]">GET /api/v1/meetings/&#123;id&#125;/action-items</code>,
          create, edit, complete, and delete via <code className="text-[12px]">action_items</code>) connect cleanly in
          Phase 17 using persisted description, completion state, due date, and meeting-specific
          assignee.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-ff-border-subtle pt-4">
          <Link href="/meetings">
            <Button
              variant="primary"
              size="sm"
              trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Open Meetings Library
            </Button>
          </Link>
          <span className="ff-meta">
            Open any meeting row to view persisted seeded action items inside Details.
          </span>
        </div>
      </div>

      {/* Reference-matched New Task Dialog Preview (`25-new-task-dialog.webp` bounded to backend schema) */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle>New task</DialogTitle>
              <Badge variant="neutral">Phase 17 Preview</Badge>
            </div>
            <DialogDescription>
              Preview aligned with persisted SQLite `action_items` fields (description, due date,
              and meeting participant assignee).
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3.5">
            <div>
              <FieldLabel htmlFor="task-preview-desc">Description</FieldLabel>
              <Textarea
                id="task-preview-desc"
                rows={3}
                className="mt-1.5"
                placeholder="Add action item description or follow-up"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="task-preview-due">Due date</FieldLabel>
                <div className="relative mt-1.5 flex items-center">
                  <Calendar
                    className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ff-ink-muted"
                    aria-hidden="true"
                  />
                  <Input id="task-preview-due" type="date" className="pl-9" />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="task-preview-assignee">Assignee</FieldLabel>
                <Input
                  id="task-preview-assignee"
                  className="mt-1.5"
                  value="Meeting participant (Phase 17)"
                  readOnly
                />
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" size="sm" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setDialogOpen(false);
                notify.info("Task mutations connect in Phase 17", {
                  description:
                    "Persisted action item creation & completion arrive in the Task Manager phase.",
                });
              }}
            >
              Create task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
