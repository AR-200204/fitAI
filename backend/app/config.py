"""Environment-driven configuration for the FitAI backend."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

# Load backend/.env if present
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


class Settings:
    """Application settings loaded from environment variables."""

    APP_NAME: str = "FitAI API"
    APP_VERSION: str = "0.1.0"

    # Hugging Face Space integration (free official Space, no paid FASHN API key)
    HF_SPACE_ID: str = os.getenv("HF_SPACE_ID", "fashn-ai/fashn-vton-1.5")
    HF_TOKEN: str = os.getenv("HF_TOKEN", "").strip()
    TRYON_TIMEOUT_SECONDS: int = int(os.getenv("TRYON_TIMEOUT_SECONDS", "180"))

    # Local SQLite database path (modular so it can be replaced later)
    DATABASE_PATH: str = os.getenv(
        "DATABASE_PATH", str(BACKEND_DIR / "data" / "fitai.db")
    )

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


settings = Settings()
