"""Environment-driven configuration for the FitAI backend."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

# Load backend/.env if present (local development)
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

VERCEL_TMP_DB_PATH = "/tmp/fitai/fitai.db"


def _is_vercel_runtime() -> bool:
    """Detect Vercel serverless runtime (read-only /var/task filesystem)."""
    return bool(
        os.getenv("VERCEL")
        or os.getenv("VERCEL_ENV")
        or str(BACKEND_DIR).replace("\\", "/").startswith("/var/task")
    )


def _normalize_database_url(raw_url: str) -> str:
    """Normalize postgres:// URLs to postgresql:// for psycopg compatibility."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://") :]
    return url


def _resolve_sqlite_path(is_vercel: bool) -> tuple[str, bool]:
    """Return (sqlite_path, is_ephemeral_tmp).

    Never resolves to a path under /var/task when running on Vercel.
    """
    explicit = os.getenv("DATABASE_PATH", "").strip()
    if explicit:
        normalized = explicit.replace("\\", "/")
        if is_vercel and normalized.startswith("/var/task"):
            return VERCEL_TMP_DB_PATH, True
        is_tmp = normalized.startswith("/tmp/") or normalized == "/tmp"
        return explicit, is_tmp

    if is_vercel:
        return VERCEL_TMP_DB_PATH, True

    return str(BACKEND_DIR / "data" / "fitai.db"), False


class Settings:
    """Application settings loaded from environment variables."""

    APP_NAME: str = "FitAI API"
    APP_VERSION: str = "0.1.0"

    IS_VERCEL: bool = _is_vercel_runtime()

    # Hugging Face Space integration (free official Space, no paid FASHN API key)
    HF_SPACE_ID: str = os.getenv("HF_SPACE_ID", "fashn-ai/fashn-vton-1.5")
    HF_TOKEN: str = os.getenv("HF_TOKEN", "").strip()
    TRYON_TIMEOUT_SECONDS: int = int(os.getenv("TRYON_TIMEOUT_SECONDS", "180"))

    # Persistent PostgreSQL URL (recommended for Vercel / production)
    DATABASE_URL: str = _normalize_database_url(os.getenv("DATABASE_URL", ""))

    # SQLite fallback path (persistent locally, ephemeral /tmp on Vercel)
    DATABASE_PATH: str
    SQLITE_IS_EPHEMERAL: bool

    # Privacy & upload constraints
    MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "10"))
    MAX_UPLOAD_BYTES: int = MAX_UPLOAD_MB * 1024 * 1024
    ALLOWED_IMAGE_EXTENSIONS: tuple[str, ...] = (".jpg", ".jpeg", ".png")
    ALLOWED_IMAGE_MIME_TYPES: tuple[str, ...] = ("image/jpeg", "image/png", "image/jpg")

    # CORS configuration (comma-separated origins)
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]

    def __init__(self) -> None:
        self.DATABASE_PATH, self.SQLITE_IS_EPHEMERAL = _resolve_sqlite_path(
            self.IS_VERCEL
        )


settings = Settings()
