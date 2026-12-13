"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton } from "@/components/ui/icon-button";

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  side?: "right" | "left";
  /** Modal drawers trap focus and show backdrop (`Details >`); nonmodal drawers allow parallel page interaction. */
  modal?: boolean;
  width?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

/** Sliding Fireflies side drawer (`Details >` panel on right, optional left navigation drawer). */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  side = "right",
  modal = true,
  width = "var(--ff-details-drawer-width)",
  children,
  footer,
  className,
}: DrawerProps) {
  const headingId = React.useId();
  const descId = React.useId();

  const panelClasses = cn(
    "ff-motion-drawer fixed bottom-0 top-0 z-40 flex max-w-[calc(100vw-24px)] flex-col bg-ff-elevated text-ff-ink focus:outline-none",
    side === "right" ? "right-0 border-l border-ff-border" : "left-0 border-r border-ff-border",
    className
  );

  const panelStyle: React.CSSProperties = {
    width,
    boxShadow:
      side === "right"
        ? "var(--ff-shadow-drawer)"
        : "8px 0 24px -6px rgba(16, 24, 40, 0.08)",
  };

  if (!modal) {
    return (
      <aside
        aria-labelledby={headingId}
        aria-describedby={description ? descId : undefined}
        aria-hidden={!open}
        data-state={open ? "open" : "closed"}
        data-side={side}
        className={panelClasses}
        style={panelStyle}
      >
        <div className="flex items-start justify-between gap-3 border-b border-ff-border px-5 py-4">
          <div className="min-w-0">
            <h2 id={headingId} className="ff-heading-section truncate">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="mt-0.5 ff-meta">
                {description}
              </p>
            ) : null}
          </div>
          <IconButton
            aria-label="Close drawer"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>
        <div className="ff-scroll-region flex-1 px-5 py-4">{children}</div>
        {footer ? (
          <div className="border-t border-ff-border-subtle px-5 py-3">{footer}</div>
        ) : null}
      </aside>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="ff-motion-backdrop fixed inset-0 z-40"
          style={{ backgroundColor: "var(--ff-backdrop)" }}
        />
        <DialogPrimitive.Content
          data-side={side}
          aria-describedby={description ? descId : undefined}
          className={panelClasses}
          style={panelStyle}
        >
          <div className="flex items-start justify-between gap-3 border-b border-ff-border px-5 py-4">
            <div className="min-w-0">
              <DialogPrimitive.Title className="ff-heading-section truncate">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description id={descId} className="mt-0.5 ff-meta">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close asChild>
              <IconButton aria-label="Close drawer" variant="ghost" size="sm">
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </DialogPrimitive.Close>
          </div>
          <div className="ff-scroll-region flex-1 px-5 py-4">{children}</div>
          {footer ? (
            <div className="border-t border-ff-border-subtle px-5 py-3">{footer}</div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
