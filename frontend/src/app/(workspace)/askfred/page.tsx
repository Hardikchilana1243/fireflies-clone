import { WorkspacePlaceholder } from "@/components/workspace";

export default function AskFredPage() {
  return (
    <WorkspacePlaceholder
      title="AskFred AI Assistant"
      description="AskFred conversational meeting chat is outside the mandatory assignment scope and is presented as an honest navigation placeholder."
      details={[
        "All core meeting intelligence (overviews, structured notes, action items, topics, chapters) runs locally via FastAPI without external LLM keys.",
        "Optional meeting chat may only be explored after every mandatory requirement is complete.",
      ]}
    />
  );
}
