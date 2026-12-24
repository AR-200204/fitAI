"""Simple modular SQLite persistence layer for FitAI.

Stores body profile measurements and try-on session metadata only.
Never stores uploaded personal body photos or generated images on disk.
"""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.config import settings


def _get_connection() -> sqlite3.Connection:
    db_path = Path(settings.DATABASE_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create database tables if they do not already exist."""
    with _get_connection() as conn:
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


def get_body_profile() -> dict[str, Any] | None:
    """Fetch the saved body profile, or None if not saved yet."""
    with _get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM body_profiles WHERE id = 1"
        ).fetchone()
    if row is None:
        return None
    data = dict(row)
    data["has_front_photo"] = bool(data["has_front_photo"])
    data["has_side_photo"] = bool(data["has_side_photo"])
    data["has_back_photo"] = bool(data["has_back_photo"])
    return data


def save_body_profile(profile: dict[str, Any]) -> dict[str, Any]:
    """Insert or update the single local user body profile."""
    now = datetime.now(timezone.utc).isoformat()
    with _get_connection() as conn:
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
            (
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
            ),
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
    now = datetime.now(timezone.utc).isoformat()
    with _get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO sessions (
                category, fit_status, recommended_size, tryon_status,
                summary, details_json, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                category,
                fit_status,
                recommended_size,
                tryon_status,
                summary,
                json.dumps(details or {}),
                now,
            ),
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
    with _get_connection() as conn:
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
