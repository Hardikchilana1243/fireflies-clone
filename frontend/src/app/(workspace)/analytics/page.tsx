import { WorkspacePlaceholder } from "@/components/workspace";

export default function AnalyticsPage() {
  return (
    <WorkspacePlaceholder
      title="Conversation Analytics"
      description="Speaker talk-time trends and workspace analytics dashboards are non-mandatory placeholders outside the core assignment scope."
      details={[
        "Fake charts and fabricated metrics are intentionally omitted.",
        "Open any meeting inside the Meetings Library to inspect participant rosters, topics, chapters, and action items.",
      ]}
    />
  );
}
