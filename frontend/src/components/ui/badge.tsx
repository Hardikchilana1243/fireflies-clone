import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "topic";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-ff-border bg-ff-neutral-active text-ff-ink-secondary",
  brand: "border-ff-brand-tint-hover bg-ff-brand-tint text-ff-brand-ink",
  success: "border-transparent bg-ff-new-badge-bg text-ff-new-badge-text",
  warning: "border-transparent bg-ff-warning-tint text-ff-warning",
  danger: "border-transparent bg-ff-danger-tint text-ff-danger",
  topic: "border-ff-border bg-ff-input text-ff-ink hover:border-ff-border-strong",
};

/** Compact Fireflies status badge or key-topic keyword pill. */
export function Badge({
  className,
  variant = "neutral",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "ff-motion-control inline-flex items-center gap-1 rounded-ff-sm border px-2 py-0.5 text-[12px] leading-[1.35] font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export interface FilterChipProps {
  label: string;
  prefix?: string;
  onRemove?: () => void;
  className?: string;
}

/** Active library filter pill with crisp Fireflies purple selection tint and `×` removal button. */
export function FilterChip({
  label,
  prefix,
  onRemove,
  className,
}: FilterChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-ff-sm border border-ff-brand-tint-hover bg-ff-brand-tint px-2 py-1 text-[12px] leading-none font-medium text-ff-brand-ink",
        className
      )}
    >
      {prefix ? <span className="text-ff-ink-muted font-normal">{prefix}:</span> : null}
      <span>{label}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${prefix ? `${prefix} ` : ""}${label} filter`}
          className="ff-motion-control inline-flex h-4 w-4 items-center justify-center rounded-ff-xs text-ff-brand-ink hover:bg-ff-brand-tint-hover"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </span>
  );
}
