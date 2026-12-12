"""Registry of all eight deterministic seed meeting fixtures."""

from app.seeds.data.client_discovery import MEETING as CLIENT_DISCOVERY
from app.seeds.data.customer_feedback import MEETING as CUSTOMER_FEEDBACK
from app.seeds.data.design_review import MEETING as DESIGN_REVIEW
from app.seeds.data.engineering_standup import MEETING as ENGINEERING_STANDUP
from app.seeds.data.marketing_review import MEETING as MARKETING_REVIEW
from app.seeds.data.product_roadmap import MEETING as PRODUCT_ROADMAP
from app.seeds.data.quarterly_review import MEETING as QUARTERLY_REVIEW
from app.seeds.data.sprint_planning import MEETING as SPRINT_PLANNING
from app.seeds.types import MeetingSeed

ALL_MEETINGS: tuple[MeetingSeed, ...] = (
    ENGINEERING_STANDUP,
    PRODUCT_ROADMAP,
    CLIENT_DISCOVERY,
    SPRINT_PLANNING,
    MARKETING_REVIEW,
    DESIGN_REVIEW,
    CUSTOMER_FEEDBACK,
    QUARTERLY_REVIEW,
)

__all__ = ["ALL_MEETINGS"]
