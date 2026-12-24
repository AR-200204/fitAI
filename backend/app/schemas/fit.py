"""Pydantic schemas for physical clothing fit prediction."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

GarmentCategory = Literal["tops", "bottoms", "one-pieces"]
FabricStretch = Literal["none", "low", "medium", "high"]
FitStatus = Literal["too_tight", "good_fit", "too_loose", "unavailable"]


class BodyMeasurements(BaseModel):
    """User body measurements in centimetres."""

    height_cm: float | None = Field(default=None, gt=50, lt=260)
    weight_kg: float | None = Field(default=None, gt=20, lt=350)
    chest_cm: float | None = Field(default=None, gt=40, lt=220)
    waist_cm: float | None = Field(default=None, gt=35, lt=220)
    hip_cm: float | None = Field(default=None, gt=40, lt=230)
    shoulder_cm: float | None = Field(default=None, gt=20, lt=90)


class GarmentMeasurements(BaseModel):
    """Actual product garment measurements in centimetres."""

    chest_cm: float | None = Field(default=None, gt=40, lt=260)
    waist_cm: float | None = Field(default=None, gt=35, lt=260)
    hip_cm: float | None = Field(default=None, gt=40, lt=260)
    length_cm: float | None = Field(default=None, gt=20, lt=220)


class SizeOption(BaseModel):
    """Optional garment measurement row for a specific label size (e.g. S, M, L)."""

    size: str = Field(min_length=1, max_length=16)
    chest_cm: float | None = Field(default=None, gt=40, lt=260)
    waist_cm: float | None = Field(default=None, gt=35, lt=260)
    hip_cm: float | None = Field(default=None, gt=40, lt=260)
    length_cm: float | None = Field(default=None, gt=20, lt=220)


class FitPredictionRequest(BaseModel):
    """Request payload for POST /api/fit-prediction."""

    body_measurements: BodyMeasurements
    garment_measurements: GarmentMeasurements | None = None
    category: GarmentCategory = "tops"
    stretch: FabricStretch = "low"
    available_sizes: list[str] = Field(default_factory=list)
    size_chart: list[SizeOption] = Field(default_factory=list)


class MeasurementDifference(BaseModel):
    """Ease calculation for a single measurement area."""

    area: str
    body_cm: float
    garment_cm: float
    difference_cm: float
    ideal_min_cm: float
    ideal_max_cm: float
    area_status: Literal["too_tight", "good_fit", "too_loose"]


class FitPredictionResponse(BaseModel):
    """Structured response for physical clothing fit prediction."""

    fit_status: FitStatus
    fit_label: str
    is_estimate: bool = True
    recommended_size: str | None = None
    measurement_differences: list[MeasurementDifference] = Field(default_factory=list)
    explanation: str
    missing_measurements: list[str] = Field(default_factory=list)
    engine: str = "rule_based_v1"
