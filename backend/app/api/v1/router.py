"""Centralized API v1 router registration."""

from fastapi import APIRouter

from app.api.v1.action_items import router as action_items_router
from app.api.v1.chapters import router as chapters_router
from app.api.v1.health import router as health_router
from app.api.v1.imports import router as imports_router
from app.api.v1.intelligence import router as intelligence_router
from app.api.v1.meetings import router as meetings_router
from app.api.v1.summaries import router as summaries_router
from app.api.v1.topics import router as topics_router
from app.api.v1.transcripts import router as transcripts_router

api_router = APIRouter()
api_router.include_router(health_router)
# Static import routes must precede dynamic /{meeting_id} routes
api_router.include_router(imports_router)
api_router.include_router(meetings_router)
api_router.include_router(transcripts_router)
api_router.include_router(summaries_router)
api_router.include_router(topics_router)
api_router.include_router(chapters_router)
api_router.include_router(intelligence_router)
api_router.include_router(action_items_router)
