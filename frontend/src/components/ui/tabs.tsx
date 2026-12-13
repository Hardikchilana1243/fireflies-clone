"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/cn";

export const Tabs = TabsPrimitive.Root;

export type TabsVariant = "underline" | "segmented";

export interface TabsListProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> {
  variant?: TabsVariant;
}

/** Fireflies tab strip: hairline `underline` (`Transcript | Details`) or crisp `segmented` (`Notes | Chapters`). */
export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  TabsListProps
>(({ className, variant = "underline", ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    data-variant={variant}
    className={cn(
      "inline-flex items-center",
      variant === "underline"
        ? "gap-5 border-b border-ff-border"
        : "rounded-ff-sm border border-ff-border bg-ff-input p-0.5",
      className
    )}
    {...props}
  />
));

TabsList.displayName = "TabsList";

export interface TabsTriggerProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> {
  variant?: TabsVariant;
}

/** Accessible keyboard-navigable tab trigger aligned with Fireflies' active `#6938EF` underline or white card segment. */
export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(({ className, variant = "underline", ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "ff-motion-control inline-flex items-center gap-1.5 ff-nav-label whitespace-nowrap select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring",
      "disabled:pointer-events-none disabled:opacity-45",
      variant === "underline"
        ? "-mb-px border-b-2 border-transparent px-1 py-2 text-ff-ink-muted hover:text-ff-heading data-[state=active]:border-ff-border-active data-[state=active]:text-ff-brand-ink"
        : "rounded-[4px] border border-transparent px-2.5 py-1 text-ff-ink-muted hover:text-ff-heading data-[state=active]:border-ff-border data-[state=active]:bg-ff-segment-active data-[state=active]:text-ff-heading",
      className
    )}
    {...props}
  />
));

TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn("mt-3 focus:outline-none", className)}
    {...props}
  />
));

TabsContent.displayName = "TabsContent";
