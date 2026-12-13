import { WorkspacePlaceholder } from "@/components/workspace";

export default function TasksPage() {
  return (
    <WorkspacePlaceholder
      title="Action Items & Tasks"
      badgeText="Phase 17 Pending"
      description="Cross-meeting action items overview connecting to GET /api/v1/meetings/{id}/action-items and PATCH /api/v1/action-items/{id} will be implemented in Phase 17."
      details={[
        "Filter tasks by status (all / incomplete / completed) and assignee.",
        "Toggle completion checkboxes with persisted completed_at audit timestamps.",
        "Deep-link directly from any task back to its source Meeting Notepad.",
      ]}
    />
  );
}
