"""Pydantic schemas for meeting intelligence regeneration."""

from pydantic import BaseModel, ConfigDict


class IntelligenceRegenerateRequest(BaseModel):
    """Explicit confirmation payload for regenerating meeting intelligence."""

    model_config = ConfigDict(extra="forbid")

    confirm_overwrite: bool = False
    include_new_action_items: bool = False
