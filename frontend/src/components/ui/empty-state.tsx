import * as React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  compact?: boolean;
}

/** Restrained neutral empty-state card/block for empty meetings, zero search hits, or zero tasks. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-ff-md border border-ff-border bg-ff-surface text-center",
        compact ? "px-4 py-6" : "px-6 py-10",
        className
      )}
      {...props}
    >
      <div
        className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-ff-md border border-ff-border bg-ff-rail text-ff-ink-muted"
        aria-hidden="true"
      >
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="ff-heading-section text-ff-heading">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-md ff-body text-ff-ink-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  );
}
