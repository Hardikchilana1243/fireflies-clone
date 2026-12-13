import * as React from "react";
import { cn } from "@/lib/cn";

export interface FieldLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

/** Compact form field label matching Fireflies dialog and filter typography. */
export function FieldLabel({
  className,
  required = false,
  children,
  ...props
}: FieldLabelProps) {
  return (
    <label className={cn("ff-form-label block", className)} {...props}>
      <span>{children}</span>
      {required ? (
        <span className="ml-0.5 text-ff-danger" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

export interface FieldErrorProps extends React.HTMLAttributes<HTMLParagraphElement> {
  message?: string | null;
}

/** Compact validation error helper message. */
export function FieldError({ className, message, ...props }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={cn("mt-1 text-[12px] leading-[1.35] font-medium text-ff-danger", className)}
      {...props}
    >
      {message}
    </p>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

/** Standard Fireflies-styled text input (`36px` compact height, crisp hairline border). */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error = false, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        aria-invalid={error || undefined}
        className={cn(
          "ff-motion-control h-[var(--ff-input-height)] w-full rounded-ff-sm border bg-ff-surface px-3 ff-body text-ff-heading placeholder:text-ff-ink-disabled",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring/25",
          error
            ? "border-ff-danger focus-visible:border-ff-danger focus-visible:ring-ff-danger/20"
            : "border-ff-border-strong focus-visible:border-ff-border-active",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

/** Fireflies-styled multi-line textarea for descriptions, notes, and pasted transcripts. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, rows = 4, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        aria-invalid={error || undefined}
        className={cn(
          "ff-motion-control w-full rounded-ff-sm border bg-ff-surface px-3 py-2 ff-body text-ff-heading placeholder:text-ff-ink-disabled",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring/25",
          error
            ? "border-ff-danger focus-visible:border-ff-danger focus-visible:ring-ff-danger/20"
            : "border-ff-border-strong focus-visible:border-ff-border-active",
          className
        )}
        {...props}
      />
    );
  }
);

Textarea.displayName = "Textarea";
