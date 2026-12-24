"""Transparent, rule-based physical clothing fit prediction engine.

Separates physical fit estimation from visual virtual try-on generation.
Designed with a clean base interface so a trained ML model can replace
RuleBasedFitPredictor in the future without modifying API routes.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.schemas.fit import (
    BodyMeasurements,
    FabricStretch,
    FitPredictionRequest,
    FitPredictionResponse,
    GarmentCategory,
    GarmentMeasurements,
    MeasurementDifference,
    SizeOption,
)


@dataclass(frozen=True)
class EaseRange:
    """Preferred ease range (garment_cm - body_cm) for a given area."""

    min_ease_cm: float
    max_ease_cm: float


# Configurable garment-specific ease thresholds (cm) for non-stretch fabric.
# Different garment categories intentionally use distinct rules.
GARMENT_EASE_RULES: dict[GarmentCategory, dict[str, EaseRange]] = {
    "tops": {
        "chest": EaseRange(min_ease_cm=4.0, max_ease_cm=14.0),
        "waist": EaseRange(min_ease_cm=2.0, max_ease_cm=16.0),
        "hip": EaseRange(min_ease_cm=2.0, max_ease_cm=16.0),
    },
    "bottoms": {
        "waist": EaseRange(min_ease_cm=0.5, max_ease_cm=5.0),
        "hip": EaseRange(min_ease_cm=2.5, max_ease_cm=10.0),
    },
    "one-pieces": {
        "chest": EaseRange(min_ease_cm=3.0, max_ease_cm=11.0),
        "waist": EaseRange(min_ease_cm=1.5, max_ease_cm=9.0),
        "hip": EaseRange(min_ease_cm=3.0, max_ease_cm=12.0),
    },
}

# Stretch adjusts how much negative/tight ease remains comfortable.
STRETCH_MIN_EASE_ADJUSTMENT_CM: dict[FabricStretch, float] = {
    "none": 0.0,
    "low": -1.5,
    "medium": -4.0,
    "high": -7.0,
}

# Priority weighting when combining multiple areas into one estimate.
AREA_LABELS: dict[str, str] = {
    "chest": "Chest",
    "waist": "Waist",
    "hip": "Hip",
}


class BaseFitPredictor(ABC):
    """Adapter interface so a future ML model can replace the rule engine."""

    @abstractmethod
    def predict(self, request: FitPredictionRequest) -> FitPredictionResponse:
        raise NotImplementedError


def _has_any_garment_measurement(garment: GarmentMeasurements | None) -> bool:
    if garment is None:
        return False
    return any(
        val is not None
        for val in (garment.chest_cm, garment.waist_cm, garment.hip_cm, garment.length_cm)
    )


def _evaluate_area(
    area: str,
    body_cm: float,
    garment_cm: float,
    base_range: EaseRange,
    stretch: FabricStretch,
) -> MeasurementDifference:
    stretch_adj = STRETCH_MIN_EASE_ADJUSTMENT_CM[stretch]
    ideal_min = round(base_range.min_ease_cm + stretch_adj, 1)
    ideal_max = round(base_range.max_ease_cm, 1)
    diff = round(garment_cm - body_cm, 1)

    if diff < ideal_min:
        status = "too_tight"
    elif diff > ideal_max:
        status = "too_loose"
    else:
        status = "good_fit"

    return MeasurementDifference(
        area=area,
        body_cm=round(body_cm, 1),
        garment_cm=round(garment_cm, 1),
        difference_cm=diff,
        ideal_min_cm=ideal_min,
        ideal_max_cm=ideal_max,
        area_status=status,
    )


def _recommend_size_from_chart(
    body: BodyMeasurements,
    size_chart: list[SizeOption],
    category: GarmentCategory,
    stretch: FabricStretch,
) -> str | None:
    """Pick the best-fitting size label when a per-size chart is supplied."""
    if not size_chart:
        return None

    rules = GARMENT_EASE_RULES[category]
    stretch_adj = STRETCH_MIN_EASE_ADJUSTMENT_CM[stretch]

    best_size: str | None = None
    best_penalty: float | None = None

    for option in size_chart:
        matched_areas = 0
        penalty = 0.0
        for area, base_range in rules.items():
            body_val = getattr(body, f"{area}_cm", None)
            garment_val = getattr(option, f"{area}_cm", None)
            if body_val is None or garment_val is None:
                continue
            matched_areas += 1
            diff = garment_val - body_val
            ideal_min = base_range.min_ease_cm + stretch_adj
            ideal_max = base_range.max_ease_cm
            midpoint = (ideal_min + ideal_max) / 2.0
            if diff < ideal_min:
                # Penalize tightness more strongly than mild looseness
                penalty += (ideal_min - diff) * 2.5
            elif diff > ideal_max:
                penalty += (diff - ideal_max) * 1.4
            else:
                penalty += abs(diff - midpoint) * 0.25

        if matched_areas == 0:
            continue
        avg_penalty = penalty / matched_areas
        if best_penalty is None or avg_penalty < best_penalty:
            best_penalty = avg_penalty
            best_size = option.size

    return best_size


class RuleBasedFitPredictor(BaseFitPredictor):
    """Rule-based fit estimator using garment-specific ease thresholds."""

    def predict(self, request: FitPredictionRequest) -> FitPredictionResponse:
        category = request.category
        stretch = request.stretch
        body = request.body_measurements
        garment = request.garment_measurements
        rules = GARMENT_EASE_RULES[category]

        missing: list[str] = []

        # Do not predict physical fit without actual garment measurements.
        if not _has_any_garment_measurement(garment):
            for area in rules:
                missing.append(f"garment_{area}_cm")
                if getattr(body, f"{area}_cm", None) is None:
                    missing.append(f"body_{area}_cm")
            return FitPredictionResponse(
                fit_status="unavailable",
                fit_label="Unavailable",
                is_estimate=True,
                recommended_size=None,
                measurement_differences=[],
                explanation=(
                    "Physical fit prediction unavailable: garment measurements are required."
                ),
                missing_measurements=missing,
                engine="rule_based_v1",
            )

        assert garment is not None
        differences: list[MeasurementDifference] = []

        for area, ease_range in rules.items():
            body_val = getattr(body, f"{area}_cm", None)
            garment_val = getattr(garment, f"{area}_cm", None)

            if body_val is None:
                missing.append(f"body_{area}_cm")
            if garment_val is None:
                missing.append(f"garment_{area}_cm")

            if body_val is not None and garment_val is not None:
                differences.append(
                    _evaluate_area(area, body_val, garment_val, ease_range, stretch)
                )

        if not differences:
            return FitPredictionResponse(
                fit_status="unavailable",
                fit_label="Unavailable",
                is_estimate=True,
                recommended_size=None,
                measurement_differences=[],
                explanation=(
                    "Physical fit prediction unavailable: garment measurements are required "
                    f"alongside matching body measurements for {category}."
                ),
                missing_measurements=missing,
                engine="rule_based_v1",
            )

        statuses = [d.area_status for d in differences]
        if "too_tight" in statuses:
            fit_status = "too_tight"
            fit_label = "Too tight"
        elif "too_loose" in statuses and "good_fit" not in statuses:
            fit_status = "too_loose"
            fit_label = "Too loose"
        elif "too_loose" in statuses:
            # Mixed good/loose areas: classify based on worst positive ease excess
            max_excess = max(d.difference_cm - d.ideal_max_cm for d in differences)
            if max_excess >= 4.0:
                fit_status = "too_loose"
                fit_label = "Too loose"
            else:
                fit_status = "good_fit"
                fit_label = "Good fit"
        else:
            fit_status = "good_fit"
            fit_label = "Good fit"

        recommended_size = _recommend_size_from_chart(
            body=body,
            size_chart=request.size_chart,
            category=category,
            stretch=stretch,
        )

        # Build clear human-readable explanation
        parts: list[str] = []
        for d in differences:
            label = AREA_LABELS.get(d.area, d.area.title())
            parts.append(
                f"{label}: garment {d.garment_cm} cm vs body {d.body_cm} cm "
                f"(ease {d.difference_cm:+.1f} cm; target {d.ideal_min_cm:+.1f} to "
                f"{d.ideal_max_cm:+.1f} cm for {category}, {stretch} stretch) -> "
                f"{d.area_status.replace('_', ' ')}"
            )

        explanation = (
            f"Estimated fit for {category} ({stretch} stretch): {fit_label}. "
            + "; ".join(parts)
            + ". This is a rule-based estimate, not a medical or body-scan measurement."
        )

        if recommended_size is None and not request.size_chart:
            explanation += (
                " A specific size could not be recommended because no per-size "
                "garment measurement chart was provided."
            )

        return FitPredictionResponse(
            fit_status=fit_status,
            fit_label=fit_label,
            is_estimate=True,
            recommended_size=recommended_size,
            measurement_differences=differences,
            explanation=explanation,
            missing_measurements=missing,
            engine="rule_based_v1",
        )


default_fit_predictor: BaseFitPredictor = RuleBasedFitPredictor()
