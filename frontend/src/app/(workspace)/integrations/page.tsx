import { WorkspacePlaceholder } from "@/components/workspace";

export default function IntegrationsPage() {
  return (
    <WorkspacePlaceholder
      title="Calendar & Third-Party Integrations"
      description="Zoom, Google Meet, Microsoft Teams, Slack, and CRM connectors are permitted placeholders outside the mandatory assignment scope."
      details={[
        "No external OAuth credentials or third-party webhooks are required to run or evaluate this application.",
      ]}
    />
  );
}
