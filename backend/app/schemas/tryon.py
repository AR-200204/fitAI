"""Pydantic schemas for virtual try-on responses."""

from __future__ import annotations

from pydantic import BaseModel


class TryOnResponse(BaseModel):
    """Response payload returned when FASHN VTON generates an image."""

    status: str
    category: str
    space_id: str
    image_data_url: str
    mime_type: str
    note: str
