import { Skeleton } from "@/components/ui";

/** Skeleton matching the standalone Fireflies Meeting Notepad layout (header, rail, split panels, player). */
export function NotepadLoadingState() {
  return (
    <div
      aria-label="Loading meeting notepad"
      aria-busy="true"
      className="flex h-dvh flex-col overflow-hidden bg-ff-surface text-ff-ink"
    >
      {/* Header Skeleton */}
      <div
        className="flex shrink-0 items-center justify-between border-b border-ff-border bg-ff-surface px-4"
        style={{ height: "var(--ff-notepad-header-height)" }}
      >
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-24 rounded-ff-sm" />
          <Skeleton className="h-5 w-52 rounded-ff-sm" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20 rounded-ff-sm" />
          <Skeleton className="h-8 w-8 rounded-ff-sm" />
        </div>
      </div>

      {/* Body Skeleton */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          className="hidden shrink-0 flex-col items-center gap-3 border-r border-ff-border bg-ff-rail py-4 md:flex"
          style={{ width: "var(--ff-notepad-rail-width)" }}
        >
          <Skeleton className="h-7 w-7 rounded-ff-sm" />
          <Skeleton className="h-7 w-7 rounded-ff-sm" />
          <Skeleton className="h-7 w-7 rounded-ff-sm" />
          <Skeleton className="h-7 w-7 rounded-ff-sm" />
        </div>

        <div className="grid min-w-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
          <div className="space-y-5 border-b border-ff-border p-6 lg:border-b-0 lg:border-r">
            <div className="space-y-2">
              <Skeleton className="h-7 w-2/3 rounded-ff-sm" />
              <Skeleton className="h-4 w-1/2 rounded-ff-sm" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-20 rounded-ff-sm" />
              <Skeleton className="h-6 w-24 rounded-ff-sm" />
              <Skeleton className="h-6 w-16 rounded-ff-sm" />
            </div>
            <div className="space-y-2.5">
              <Skeleton className="h-5 w-28 rounded-ff-sm" />
              <Skeleton className="h-4 w-full rounded-ff-sm" />
              <Skeleton className="h-4 w-11/12 rounded-ff-sm" />
              <Skeleton className="h-4 w-4/5 rounded-ff-sm" />
            </div>
            <div className="space-y-2.5 pt-2">
              <Skeleton className="h-5 w-32 rounded-ff-sm" />
              <Skeleton className="h-10 w-full rounded-ff-sm" />
              <Skeleton className="h-10 w-full rounded-ff-sm" />
            </div>
          </div>

          <div className="space-y-5 p-6">
            <Skeleton className="h-9 w-full rounded-ff-sm" />
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-6 w-6 rounded-full" />
                  <Skeleton className="h-4 w-28 rounded-ff-sm" />
                  <Skeleton className="h-3.5 w-12 rounded-ff-sm" />
                </div>
                <Skeleton className="h-4 w-full rounded-ff-sm" />
                <Skeleton className="h-4 w-5/6 rounded-ff-sm" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Media Player Skeleton */}
      <div
        className="flex shrink-0 items-center justify-between border-t border-ff-border bg-ff-surface px-4"
        style={{ height: "var(--ff-player-height)" }}
      >
        <Skeleton className="h-4 w-24 rounded-ff-sm" />
        <Skeleton className="h-8 w-36 rounded-full" />
        <Skeleton className="h-4 w-28 rounded-ff-sm" />
      </div>
    </div>
  );
}
