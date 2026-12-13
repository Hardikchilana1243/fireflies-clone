import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type IconButtonVariant = "outline" | "ghost" | "brand" | "danger";
export type IconButtonSize = "sm" | "md" | "lg";
export type IconButtonShape = "square" | "circle";

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** Mandatory accessible label for icon-only actions. */
  "aria-label": string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  shape?: IconButtonShape;
  loading?: boolean;
  active?: boolean;
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  outline:
    "border border-ff-border-strong bg-ff-surface text-ff-ink hover:bg-ff-hover hover:text-ff-heading active:bg-ff-neutral-active",
  ghost:
    "border border-transparent bg-transparent text-ff-ink-muted hover:bg-ff-hover hover:text-ff-heading active:bg-ff-neutral-active",
  brand:
    "border border-transparent bg-ff-brand-alt text-white hover:bg-ff-brand-hover active:opacity-95",
  danger:
    "border border-transparent bg-transparent text-ff-danger hover:bg-ff-danger-tint active:opacity-90",
};

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "h-7 w-7",
  md: "h-[var(--ff-icon-btn-size)] w-[var(--ff-icon-btn-size)]",
  lg: "h-[38px] w-[38px]",
};

/** Compact icon-only button matching Fireflies toolbar search, ellipsis (`...`), close, and Play controls. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = "outline",
      size = "md",
      shape = "square",
      loading = false,
      active = false,
      disabled = false,
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-active={active ? "true" : undefined}
        className={cn(
          "ff-motion-control inline-flex shrink-0 items-center justify-center select-none",
          shape === "circle" ? "rounded-full" : "rounded-ff-sm",
          SIZE_CLASSES[size],
          VARIANT_CLASSES[variant],
          active && variant === "ghost" && "bg-ff-brand-tint text-ff-brand-hover",
          active && variant === "outline" && "border-ff-border-active bg-ff-brand-tint text-ff-brand-hover",
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          children
        )}
      </button>
    );
  }
);

IconButton.displayName = "IconButton";
