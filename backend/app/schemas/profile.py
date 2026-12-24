"""Pydantic schemas for body profile endpoints."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


class BodyProfilePayload(BaseModel):
    """Input/output model for user body measurements (stored internally in cm/kg)."""

    height_cm: float | None = Field(default=None, gt=50, lt=260)
    weight_kg: float | None = Field(default=None, gt=20, lt=350)
    chest_cm: float | None = Field(default=None, gt=40, lt=220)
    waist_cm: float | None = Field(default=None, gt=35, lt=220)
    hip_cm: float | None = Field(default=None, gt=40, lt=230)
    shoulder_cm: float | None = Field(default=None, gt=20, lt=90)
    preferred_unit: Literal["cm", "in"] = "cm"
    has_front_photo: bool = False
    has_side_photo: bool = False
    has_back_photo: bool = False


class BodyProfileResponse(BodyProfilePayload):
    """Response model including server timestamp."""

    id: int = 1
    updated_at: str
