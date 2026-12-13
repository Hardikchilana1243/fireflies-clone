import * as React from "react";
import { SettingsViewClient } from "./_components/settings-view-client";

export default function SettingsPage() {
  return (
    <React.Suspense fallback={<div className="px-6 py-5 ff-meta">Loading Settings...</div>}>
      <SettingsViewClient />
    </React.Suspense>
  );
}
