"use client";

import { Calendar, CheckCircle2, Circle, Plus } from "lucide-react";
import type { ActionItem } from "@/lib/api";
import { Avatar, Badge, Button, Tooltip, notify } from "@/components/ui";
import { cn } from "@/lib/cn";

export interface ActionItemsSectionProps {
  actionItems: ActionItem[];
}

/** Read-only persisted action items section (`description`, `assignee`, `is_completed`, `due_date`). */
export function ActionItemsSection({ actionItems }: ActionItemsSectionProps) {
  const completedCount = actionItems.filter((item) => item.is_completed).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="ff-meta ff-tabular-time">
            {completedCount} of {actionItems.length} completed
          </span>
          <Badge variant="neutral">Read view · Phase 17</Badge>
        </div>

        <Tooltip content="Action item creation connects in Phase 17" side="top">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() =>
              notify.info("Action item editing arrives in Phase 17", {
                description:
                  "Adding, editing, assigning, and toggling persisted tasks connects in Phase 17.",
              })
            }
            className="h-7 text-[11px]"
          >
            Add task
          </Button>
        </Tooltip>
      </div>

      {actionItems.length === 0 ? (
        <div className="rounded-ff-sm border border-dashed border-ff-border bg-ff-subcard px-4 py-5 text-center">
          <p className="ff-meta">No action items recorded for this meeting.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {actionItems.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-2.5 rounded-ff-sm border border-ff-border bg-ff-subcard px-3 py-2.5"
            >
              <span
                aria-label={item.is_completed ? "Completed" : "Incomplete"}
                title="Completion toggles persist in Phase 17"
                className="mt-0.5 shrink-0"
              >
                {item.is_completed ? (
                  <CheckCircle2 className="h-4 w-4 text-ff-success" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 text-ff-ink-muted" aria-hidden="true" />
                )}
              </span>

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
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
