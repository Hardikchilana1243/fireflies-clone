import { WorkspacePlaceholder } from "@/components/workspace";

export default function AiSkillsPage() {
  return (
    <WorkspacePlaceholder
      title="AI Skills"
      description="Custom prompt templates and automated workflow skills are non-mandatory Fireflies workspace placeholders."
      details={[
        "Automated summaries, action items, key topics, and chapters are generated automatically for imported meetings in the Meetings Library.",
      ]}
    />
  );
}
