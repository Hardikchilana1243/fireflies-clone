import * as React from "react";
import { AlertCircle, RotateCw } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";

export interface ErrorStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
}

/** Compact Fireflies-styled API or validation failure banner with accessible `role="alert"` and optional retry. */
export function ErrorState({
  title = "Unable to load content",
  message,
  onRetry,
  retryLabel = "Retry",
  retrying = false,
  className,
  ...props
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-3 rounded-ff-md border border-ff-danger/25 bg-ff-danger-tint px-4 py-3.5 sm:flex-row sm:items-center",
        className
      )}
      {...props}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ff-danger" aria-hidden="true" />
        <div>
          <p className="ff-row-title text-[13px] text-ff-heading">{title}</p>
          <p className="mt-0.5 text-[13px] leading-[1.4] text-ff-ink-secondary">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          loading={retrying}
          leadingIcon={<RotateCw className="h-3.5 w-3.5" />}
          onClick={onRetry}
          className="shrink-0"
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
