import { WorkspacePlaceholder } from "@/components/workspace";

export default function VoiceAgentsPage() {
  return (
    <WorkspacePlaceholder
      title="Voice Agents & Live Meeting Bot"
      description="Live meeting bots, real-time audio capture, and speech-to-text streaming are permitted placeholders outside the mandatory assignment scope."
      details={[
        "Use Meetings Library and the upcoming Capture dialog (Phase 18) to upload .txt/.vtt files, paste transcripts, or create manual meetings.",
      ]}
    />
  );
}
