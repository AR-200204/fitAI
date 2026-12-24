"""FastAPI entry point for the FitAI backend."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routes import fit, health, profile, tryon

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Safely initialize the configured database without blocking app startup.

    If the database is temporarily unavailable (or on a cold serverless boot),
    the API still starts and ``/api/health`` reports the truthful database status.
    """
    status = init_db(raise_on_error=False)
    if status.get("status") != "ok":
        logger.warning(
            "Startup database status=%s mode=%s error=%s",
            status.get("status"),
            status.get("storage_mode"),
            status.get("error"),
        )
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "FitAI MVP backend combining FASHN VTON 1.5 (Hugging Face Space) virtual try-on "
        "with a separate, transparent rule-based physical fit prediction engine."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(profile.router)
app.include_router(fit.router)
app.include_router(tryon.router)
