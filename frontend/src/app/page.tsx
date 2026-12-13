import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/landing-page";

export const metadata: Metadata = {
  title: "Fireflies.ai Clone | Meeting Notes, Transcripts & Action Items",
  description:
    "Interactive full-stack Fireflies.ai clone featuring timestamped transcripts, synchronized playback, editable summaries, and SQLite-backed task tracking.",
};

/** Public marketing-style landing page with direct evaluator access to the demo workspace. */
export default function RootPage() {
  return <LandingPage />;
}
