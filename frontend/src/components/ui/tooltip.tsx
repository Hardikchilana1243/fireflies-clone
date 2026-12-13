"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/cn";

export function TooltipProvider({
  delayDuration = 200,
  skipDelayDuration = 150,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      {...props}
    />
  );
}

export const TooltipRoot = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export type TooltipContentProps = React.ComponentPropsWithoutRef<
  typeof TooltipPrimitive.Content
>;

/** Crisp Fireflies-style floating tooltip pill (`#FFFFFF`, hairline border, tabular shortcut support). */
export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  TooltipContentProps
>(({ className, sideOffset = 6, collisionPadding = 8, children, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "ff-motion-tooltip z-50 select-none rounded-ff-sm border border-ff-border bg-ff-elevated px-2.5 py-1 ff-tooltip-text",
        className
      )}
      style={{ boxShadow: "var(--ff-shadow-subtle)" }}
      {...props}
    >
      {children}
    </TooltipPrimitive.Content>
  </TooltipPrimitive.Portal>
));

TooltipContent.displayName = "TooltipContent";

export interface TooltipProps {
  content: React.ReactNode;
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  delayDuration?: number;
  disabled?: boolean;
  children: React.ReactNode;
}

/** Accessible hover/focus tooltip wrapper for icon-only controls, avatars, and playback buttons. */
export function Tooltip({
  content,
  shortcut,
  side = "top",
  align = "center",
  delayDuration = 200,
  disabled = false,
  children,
}: TooltipProps) {
  if (disabled || !content) {
    return <>{children}</>;
  }

  return (
    <TooltipPrimitive.Root delayDuration={delayDuration} disableHoverableContent>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipContent side={side} align={align}>
        <span className="inline-flex items-center gap-1.5">
          <span>{content}</span>
          {shortcut ? (
            <kbd className="rounded-ff-xs border border-ff-border bg-ff-input px-1 py-0.5 text-[10px] leading-none font-medium text-ff-ink-muted">
              {shortcut}
            </kbd>
          ) : null}
        </span>
      </TooltipContent>
    </TooltipPrimitive.Root>
  );
}
