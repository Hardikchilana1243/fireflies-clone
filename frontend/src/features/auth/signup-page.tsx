"use client";

import * as React from "react";
import { DemoAuthShell } from "./demo-auth-shell";

const SIGNUP_HIGHLIGHTS = [
  "Instant access to 8 realistic meetings, 291 transcript segments, and 42 tasks",
  "Upload .txt/.vtt transcripts, edit notes inline, and sync simulated playback",
  "Persistent SQLite storage with zero account signup or personal credentials",
];

export function SignupPage() {
  return (
    <DemoAuthShell
      mode="signup"
      heading="Get Started with Demo Workspace"
      subtitle="Explore the full Fireflies-inspired meeting workspace immediately using the preconfigured Alex Morgan demo identity."
      primaryCtaLabel="Create Demo Workspace"
      highlights={SIGNUP_HIGHLIGHTS}
      switchPrompt="Already exploring the demo?"
      switchLinkLabel="Back to Sign In"
      switchHref="/login"
    />
  );
}
