import * as React from "react";
import { MeetingsLibrary } from "@/features/meetings/components/meetings-library";
import { MeetingsLoadingState } from "@/features/meetings/components/meetings-loading-state";

export default function MeetingsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex-1 px-4 py-5 lg:px-6">
          <MeetingsLoadingState />
        </div>
      }
    >
      <MeetingsLibrary />
    </React.Suspense>
  );
}
