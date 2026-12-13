import * as React from "react";
import { cn } from "@/lib/cn";

export type SkeletonProps = React.HTMLAttributes<HTMLDivElement>;

/** Neutral loading placeholder block respecting `prefers-reduced-motion`. */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse motion-reduce:animate-none rounded-ff-xs bg-ff-neutral-active",
        className
      )}
      {...props}
    />
  );
}

/** Reference-geometry loading placeholder matching a Fireflies Meetings Library row card. */
export function MeetingRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex min-h-[var(--ff-meeting-row-min-height)] items-center gap-3.5 rounded-ff-md border border-ff-border bg-ff-surface px-4 py-3"
    >
      <Skeleton className="h-[var(--ff-meeting-avatar-size)] w-[var(--ff-meeting-avatar-size)] shrink-0 rounded-ff-sm" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-56 max-w-[70%]" />
        <Skeleton className="h-3 w-72 max-w-[85%]" />
      </div>
      <div className="hidden items-center gap-2 sm:flex">
        <Skeleton className="h-8 w-8 rounded-ff-sm" />
        <Skeleton className="h-8 w-20 rounded-ff-sm" />
      </div>
    </div>
  );
}

/** Loading placeholder for transcript turns (`speaker` badge, name/timestamp, and dialogue lines). */
export function TranscriptSegmentSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-2 py-2.5">
      <div className="flex items-center gap-2">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3 w-12" />
      </div>
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
    </div>
  );
}

/** Loading placeholder for summary overview, notes, and key topic badges. */
export function SummarySkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-6 w-20 rounded-ff-sm" />
        <Skeleton className="h-6 w-24 rounded-ff-sm" />
        <Skeleton className="h-6 w-16 rounded-ff-sm" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
      <div className="space-y-2 pt-1">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3.5 w-5/6" />
        <Skeleton className="h-3.5 w-4/6" />
      </div>
    </div>
  );
}
