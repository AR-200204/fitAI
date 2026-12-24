"""Health check route."""

from __future__ import annotations

from fastapi import APIRouter

from app.config import settings
from app.database import get_database_status

router = APIRouter(tags=["health"])


@router.get("/api/health")
def health_check() -> dict[str, object]:
    """Return backend health status and truthful live database status."""
    db_status = get_database_status()
    overall_status = "ok" if db_status.get("status") == "ok" else "degraded"

    return {
        "status": overall_status,
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": "vercel" if settings.IS_VERCEL else "local",
        "hf_space_id": settings.HF_SPACE_ID,
        "hf_token_configured": bool(settings.HF_TOKEN),
        "max_upload_mb": settings.MAX_UPLOAD_MB,
        "database": db_status,
    }
