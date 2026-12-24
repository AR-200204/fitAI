"""Body profile and session metadata routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.database import get_body_profile, list_recent_sessions, save_body_profile
from app.schemas.profile import BodyProfilePayload, BodyProfileResponse

router = APIRouter(tags=["profile"])


@router.get("/api/profile", response_model=BodyProfileResponse | None)
def read_profile() -> dict[str, object] | None:
    """Return the saved body profile, or null if none has been saved yet."""
    try:
        return get_body_profile()
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Database is temporarily unavailable while reading body profile.",
        ) from exc


@router.post("/api/profile", response_model=BodyProfileResponse)
def upsert_profile(payload: BodyProfilePayload) -> dict[str, object]:
    """Validate and save the user's body measurements (never saves photos)."""
    try:
        saved = save_body_profile(payload.model_dump())
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Database is temporarily unavailable while saving body profile.",
        ) from exc
    return saved


@router.get("/api/sessions")
def get_sessions(limit: int = 10) -> list[dict[str, object]]:
    """Return recent try-on/fit session metadata (no image contents stored)."""
    safe_limit = max(1, min(limit, 50))
    try:
        return list_recent_sessions(limit=safe_limit)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Database is temporarily unavailable while reading recent sessions.",
        ) from exc
