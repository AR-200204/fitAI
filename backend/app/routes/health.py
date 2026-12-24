"""Health check route."""

from __future__ import annotations

from fastapi import APIRouter

from app.config import settings

router = APIRouter(tags=["health"])


@router.get("/api/health")
def health_check() -> dict[str, object]:
    """Return backend health status and non-secret configuration info."""
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "hf_space_id": settings.HF_SPACE_ID,
        "hf_token_configured": bool(settings.HF_TOKEN),
        "max_upload_mb": settings.MAX_UPLOAD_MB,
    }
