from fastapi import FastAPI

from app.api.v1.health import router as health_router


def create_app() -> FastAPI:
    """Create and configure the minimal FastAPI application."""
    app = FastAPI(
        title="Fireflies.ai Clone API",
        version="0.1.0",
        description="Meeting Notes & Transcription Platform API (Phase 1 initialization).",
        docs_url="/docs",
        redoc_url="/redoc",
    )
    app.include_router(health_router, prefix="/api/v1")
    return app


app = create_app()
