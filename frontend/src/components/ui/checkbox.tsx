"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/cn";

export type CheckedState = boolean | "indeterminate";

export interface CheckboxProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>,
    "checked" | "onCheckedChange"
  > {
  checked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Optional strikethrough label effect for completed action items. */
  strikeWhenChecked?: boolean;
}

/** Accessible Fireflies-style compact checkbox supporting checked, unchecked, and indeterminate states. */
export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(
  (
    {
      className,
      checked,
      defaultChecked,
      onCheckedChange,
      label,
      description,
      strikeWhenChecked = false,
      disabled = false,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const controlId = id ?? generatedId;
    const isChecked = checked === true;

    const root = (
      <CheckboxPrimitive.Root
        ref={ref}
        id={controlId}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          "ff-motion-checkbox inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-ff-xs border border-ff-border-strong bg-ff-surface text-white",
          "hover:border-ff-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring focus-visible:ring-offset-1 focus-visible:ring-offset-ff-surface",
          "data-[state=checked]:border-ff-brand data-[state=checked]:bg-ff-brand",
          "data-[state=indeterminate]:border-ff-brand data-[state=indeterminate]:bg-ff-brand",
          className
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
          {checked === "indeterminate" ? (
            <Minus className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    );

    if (!label && !description) {
      return root;
    }

    return (
      <div className="flex items-start gap-2.5">
        <div className="pt-0.5">{root}</div>
        <div className="min-w-0 flex-1">
          {label ? (
            <label
              htmlFor={controlId}
              className={cn(
                "ff-motion-control block cursor-pointer ff-body select-none",
                strikeWhenChecked && isChecked ? "text-ff-ink-muted line-through" : "text-ff-ink",
                disabled && "cursor-not-allowed opacity-60"
              )}
            >
              {label}
            </label>
          ) : null}
          {description ? <p className="mt-0.5 ff-meta">{description}</p> : null}
        </div>
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";
