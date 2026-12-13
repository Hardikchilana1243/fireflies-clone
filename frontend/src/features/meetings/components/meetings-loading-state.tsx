import { MeetingRowSkeleton, Skeleton } from "@/components/ui";

/** Reference-geometry Meetings Library loading skeleton state. */
export function MeetingsLoadingState() {
  return (
    <div aria-label="Loading meetings" aria-busy="true" className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <MeetingRowSkeleton />
        <MeetingRowSkeleton />
      </div>
      <div className="space-y-2 pt-2">
        <Skeleton className="h-4 w-28" />
        <MeetingRowSkeleton />
        <MeetingRowSkeleton />
      </div>
    </div>
  );
}
