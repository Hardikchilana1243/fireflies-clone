import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "link";
export type ButtonSize = "sm" | "md";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-ff-brand text-white hover:bg-ff-brand-hover active:opacity-95",
  secondary:
    "border border-ff-border-strong bg-ff-surface text-ff-ink hover:bg-ff-hover hover:text-ff-heading active:bg-ff-neutral-active",
  ghost:
    "border border-transparent bg-transparent text-ff-ink hover:bg-ff-hover hover:text-ff-heading active:bg-ff-neutral-active",
  destructive:
    "border border-transparent bg-ff-danger text-white hover:bg-ff-danger-hover active:opacity-95",
  link:
    "border border-transparent bg-transparent text-ff-brand-hover hover:underline px-1 h-auto",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-[var(--ff-btn-height-sm)] rounded-ff-sm px-2.5 text-[12px] leading-none font-medium gap-1.5",
  md: "h-[var(--ff-btn-height-md)] rounded-ff-sm px-3.5 ff-btn-text gap-2",
};

/** Fireflies-styled reusable action button supporting primary, secondary, ghost, destructive, and link variants. */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      loading = false,
      disabled = false,
      leadingIcon,
      trailingIcon,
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
        className={cn(
          "ff-motion-control inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
          variant !== "link" && SIZE_CLASSES[size],
          VARIANT_CLASSES[variant],
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : leadingIcon ? (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {leadingIcon}
          </span>
        ) : null}
        <span>{children}</span>
        {!loading && trailingIcon ? (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {trailingIcon}
          </span>
        ) : null}
      </button>
    );
  }
);

Button.displayName = "Button";
