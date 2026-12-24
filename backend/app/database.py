"""Modular persistence layer for FitAI supporting PostgreSQL and SQLite.

Priority:
1. PostgreSQL via ``DATABASE_URL`` (recommended persistent database for Vercel/production).
2. Local SQLite at ``backend/data/fitai.db`` for local development.
3. Temporary SQLite fallback at ``/tmp/fitai/fitai.db`` on Vercel when ``DATABASE_URL``
   is not configured (TESTING ONLY — NOT persistent across serverless instances).

Never attempts to create or write database files under ``/var/task``.
Never stores uploaded personal body photos or generated images.
"""

from __future__ import annotations

import json
import logging
import os
import re
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

from app.config import VERCEL_TMP_DB_PATH, settings

logger = logging.getLogger(__name__)

_db_initialized: bool = False
_db_last_error: str | None = None


def _sanitize_error(exc: Exception) -> str:
    """Strip potential credentials/connection strings from database error text."""
    msg = f"{type(exc).__name__}: {exc}"
    msg = re.sub(r"postgres(?:ql)?://\S+", "postgresql://[REDACTED]", msg)
    if settings.DATABASE_URL:
        msg = msg.replace(settings.DATABASE_URL, "[REDACTED_DATABASE_URL]")
    return msg


def _is_postgres_configured() -> bool:
    return bool(os.getenv("DATABASE_URL", "").strip() or settings.DATABASE_URL)


def _active_database_url() -> str:
    raw = os.getenv("DATABASE_URL", "").strip()
    if raw:
        if raw.startswith("postgres://"):
            return "postgresql://" + raw[len("postgres://") :]
        return raw
    return settings.DATABASE_URL


def _active_sqlite_path() -> tuple[Path, bool]:
    """Resolve the active SQLite path dynamically (safe for tests & Vercel)."""
    raw_env = os.getenv("DATABASE_PATH", "").strip()
    if raw_env:
        normalized = raw_env.replace("\\", "/")
        if settings.IS_VERCEL and normalized.startswith("/var/task"):
            return Path(VERCEL_TMP_DB_PATH), True
        is_ephemeral = normalized.startswith("/tmp/") or normalized == "/tmp"
        return Path(raw_env), is_ephemeral

    return Path(settings.DATABASE_PATH), settings.SQLITE_IS_EPHEMERAL


def _get_sqlite_connection() -> sqlite3.Connection:
    db_path, _ = _active_sqlite_path()
    normalized = str(db_path).replace("\\", "/")
    if settings.IS_VERCEL and normalized.startswith("/var/task"):
        raise RuntimeError(
            "Refusing to create SQLite database inside read-only /var/task directory."
        )
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def _get_postgres_connection() -> Iterator[Any]:
    try:
        import psycopg
        from psycopg.rows import dict_row
    except ImportError as exc:
        raise RuntimeError(
            "DATABASE_URL is set, but 'psycopg' is not installed. "
            "Install it via 'pip install \"psycopg[binary]>=3.2.0\"'."
        ) from exc

    db_url = _active_database_url()
    conn = psycopg.connect(db_url, row_factory=dict_row, connect_timeout=5)
    try:
        yield conn
    finally:
        conn.close()


def _init_sqlite_tables() -> None:
    with _get_sqlite_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS body_profiles (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                height_cm REAL,
                weight_kg REAL,
                chest_cm REAL,
                waist_cm REAL,
                hip_cm REAL,
                shoulder_cm REAL,
                preferred_unit TEXT NOT NULL DEFAULT 'cm',
                has_front_photo INTEGER NOT NULL DEFAULT 0,
                has_side_photo INTEGER NOT NULL DEFAULT 0,
                has_back_photo INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT NOT NULL,
                fit_status TEXT,
                recommended_size TEXT,
                tryon_status TEXT NOT NULL,
                summary TEXT,
                details_json TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _init_postgres_tables() -> None:
    with _get_postgres_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS body_profiles (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    height_cm DOUBLE PRECISION,
                    weight_kg DOUBLE PRECISION,
                    chest_cm DOUBLE PRECISION,
                    waist_cm DOUBLE PRECISION,
                    hip_cm DOUBLE PRECISION,
                    shoulder_cm DOUBLE PRECISION,
                    preferred_unit TEXT NOT NULL DEFAULT 'cm',
                    has_front_photo INTEGER NOT NULL DEFAULT 0,
                    has_side_photo INTEGER NOT NULL DEFAULT 0,
                    has_back_photo INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS sessions (
                    id SERIAL PRIMARY KEY,
                    category TEXT NOT NULL,
                    fit_status TEXT,
                    recommended_size TEXT,
                    tryon_status TEXT NOT NULL,
                    summary TEXT,
                    details_json TEXT,
                    created_at TEXT NOT NULL
                )
                """
            )
        conn.commit()


def init_db(*, raise_on_error: bool = True) -> dict[str, Any]:
    """Initialize database tables safely.

    When ``raise_on_error=False`` (used during FastAPI lifespan startup),
    errors are recorded and returned so ``/api/health`` can still start and
    report the real database status.
    """
    global _db_initialized, _db_last_error
    try:
        if _is_postgres_configured():
            _init_postgres_tables()
        else:
            _init_sqlite_tables()
        _db_initialized = True
        _db_last_error = None
    except Exception as exc:
        _db_initialized = False
        _db_last_error = _sanitize_error(exc)
        logger.warning("Database initialization failed: %s", _db_last_error)
        if raise_on_error:
            raise
    return get_database_status()


def _ensure_initialized() -> None:
    """Lazy retry of table initialization if startup DB init failed or /tmp reset."""
    global _db_initialized
    if not _db_initialized:
        init_db(raise_on_error=True)


def get_database_status() -> dict[str, Any]:
    """Return truthful live database connectivity and persistence metadata."""
    is_pg = _is_postgres_configured()

    if is_pg:
        backend = "postgresql"
        storage_mode = "postgresql"
        persistent = True
        location = "postgresql (configured via DATABASE_URL)"
        warning: str | None = None
        try:
            with _get_postgres_connection() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
                    cur.fetchone()
            return {
                "status": "ok" if _db_initialized else "degraded",
                "backend": backend,
                "storage_mode": storage_mode,
                "persistent": persistent,
                "initialized": _db_initialized,
                "location": location,
                "warning": (
                    "Connected to PostgreSQL, but tables are not initialized yet."
                    if not _db_initialized
                    else warning
                ),
                "error": _db_last_error,
            }
        except Exception as exc:
            err = _sanitize_error(exc)
            return {
                "status": "error",
                "backend": backend,
                "storage_mode": storage_mode,
                "persistent": persistent,
                "initialized": _db_initialized,
                "location": location,
                "warning": "PostgreSQL is unreachable; database-backed endpoints may fail.",
                "error": err,
            }

    # SQLite mode (local persistent file or ephemeral Vercel /tmp fallback)
    db_path, is_ephemeral = _active_sqlite_path()
    backend = "sqlite"
    storage_mode = "sqlite_ephemeral_tmp" if is_ephemeral else "sqlite_local"
    persistent = not is_ephemeral
    warning = (
        "Using temporary SQLite fallback at /tmp/fitai/fitai.db for testing only. "
        "Data is NOT persistent across serverless cold starts or instances. "
        "Set DATABASE_URL to a PostgreSQL database for persistent storage."
        if is_ephemeral
        else None
    )

    try:
        with _get_sqlite_connection() as conn:
            conn.execute("SELECT 1").fetchone()
        return {
            "status": "ok" if _db_initialized else "degraded",
            "backend": backend,
            "storage_mode": storage_mode,
            "persistent": persistent,
            "initialized": _db_initialized,
            "location": str(db_path),
            "warning": warning,
            "error": _db_last_error,
        }
    except Exception as exc:
        err = _sanitize_error(exc)
        return {
            "status": "error",
            "backend": backend,
            "storage_mode": storage_mode,
            "persistent": persistent,
            "initialized": _db_initialized,
            "location": str(db_path),
            "warning": warning or "SQLite database is unavailable.",
            "error": err,
        }


def _row_to_profile(row: Any) -> dict[str, Any]:
    data = dict(row)
    data["has_front_photo"] = bool(data["has_front_photo"])
    data["has_side_photo"] = bool(data["has_side_photo"])
    data["has_back_photo"] = bool(data["has_back_photo"])
    return data


def get_body_profile() -> dict[str, Any] | None:
    """Fetch the saved body profile, or None if not saved yet."""
    _ensure_initialized()
    if _is_postgres_configured():
        with _get_postgres_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT * FROM body_profiles WHERE id = 1")
                row = cur.fetchone()
    else:
        with _get_sqlite_connection() as conn:
            row = conn.execute(
                "SELECT * FROM body_profiles WHERE id = 1"
            ).fetchone()

    if row is None:
        return None
    return _row_to_profile(row)


def save_body_profile(profile: dict[str, Any]) -> dict[str, Any]:
    """Insert or update the single user body profile."""
    _ensure_initialized()
    now = datetime.now(timezone.utc).isoformat()
    params = (
        profile.get("height_cm"),
        profile.get("weight_kg"),
        profile.get("chest_cm"),
        profile.get("waist_cm"),
        profile.get("hip_cm"),
        profile.get("shoulder_cm"),
        profile.get("preferred_unit", "cm"),
        1 if profile.get("has_front_photo") else 0,
        1 if profile.get("has_side_photo") else 0,
        1 if profile.get("has_back_photo") else 0,
        now,
    )

    if _is_postgres_configured():
        with _get_postgres_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO body_profiles (
                        id, height_cm, weight_kg, chest_cm, waist_cm, hip_cm,
                        shoulder_cm, preferred_unit, has_front_photo, has_side_photo,
                        has_back_photo, updated_at
                    )
                    VALUES (1, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        height_cm = EXCLUDED.height_cm,
                        weight_kg = EXCLUDED.weight_kg,
                        chest_cm = EXCLUDED.chest_cm,
                        waist_cm = EXCLUDED.waist_cm,
                        hip_cm = EXCLUDED.hip_cm,
                        shoulder_cm = EXCLUDED.shoulder_cm,
                        preferred_unit = EXCLUDED.preferred_unit,
                        has_front_photo = EXCLUDED.has_front_photo,
                        has_side_photo = EXCLUDED.has_side_photo,
                        has_back_photo = EXCLUDED.has_back_photo,
                        updated_at = EXCLUDED.updated_at
                    """,
                    params,
                )
            conn.commit()
    else:
        with _get_sqlite_connection() as conn:
            conn.execute(
                """
                INSERT INTO body_profiles (
                    id, height_cm, weight_kg, chest_cm, waist_cm, hip_cm,
                    shoulder_cm, preferred_unit, has_front_photo, has_side_photo,
                    has_back_photo, updated_at
                )
                VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    height_cm = excluded.height_cm,
                    weight_kg = excluded.weight_kg,
                    chest_cm = excluded.chest_cm,
                    waist_cm = excluded.waist_cm,
                    hip_cm = excluded.hip_cm,
                    shoulder_cm = excluded.shoulder_cm,
                    preferred_unit = excluded.preferred_unit,
                    has_front_photo = excluded.has_front_photo,
                    has_side_photo = excluded.has_side_photo,
                    has_back_photo = excluded.has_back_photo,
                    updated_at = excluded.updated_at
                """,
                params,
            )
            conn.commit()

    return get_body_profile()  # type: ignore[return-value]


def record_session(
    *,
    category: str,
    tryon_status: str,
    fit_status: str | None = None,
    recommended_size: str | None = None,
    summary: str | None = None,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Log metadata for a try-on or fit-prediction session (no image bytes)."""
    _ensure_initialized()
    now = datetime.now(timezone.utc).isoformat()
    payload = (
        category,
        fit_status,
        recommended_size,
        tryon_status,
        summary,
        json.dumps(details or {}),
        now,
    )

    if _is_postgres_configured():
        with _get_postgres_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO sessions (
                        category, fit_status, recommended_size, tryon_status,
                        summary, details_json, created_at
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    RETURNING id
                    """,
                    payload,
                )
                row = cur.fetchone()
                session_id = row["id"] if row else None
            conn.commit()
    else:
        with _get_sqlite_connection() as conn:
            cur = conn.execute(
                """
                INSERT INTO sessions (
                    category, fit_status, recommended_size, tryon_status,
                    summary, details_json, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                payload,
            )
            conn.commit()
            session_id = cur.lastrowid

    return {
        "id": session_id,
        "category": category,
        "fit_status": fit_status,
        "recommended_size": recommended_size,
        "tryon_status": tryon_status,
        "summary": summary,
        "details": details or {},
        "created_at": now,
    }


def list_recent_sessions(limit: int = 10) -> list[dict[str, Any]]:
    """Return recent session metadata entries ordered newest first."""
    _ensure_initialized()
    if _is_postgres_configured():
        with _get_postgres_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT * FROM sessions ORDER BY id DESC LIMIT %s", (limit,)
                )
                rows = cur.fetchall()
    else:
        with _get_sqlite_connection() as conn:
            rows = conn.execute(
                "SELECT * FROM sessions ORDER BY id DESC LIMIT ?", (limit,)
            ).fetchall()

    results: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        try:
            item["details"] = json.loads(item.pop("details_json") or "{}")
        except json.JSONDecodeError:
            item["details"] = {}
        results.append(item)
    return results
