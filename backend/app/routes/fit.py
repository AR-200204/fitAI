"""Physical clothing fit prediction route."""

from __future__ import annotations

from fastapi import APIRouter

from app.schemas.fit import FitPredictionRequest, FitPredictionResponse
from app.services.fit_predictor import default_fit_predictor

router = APIRouter(tags=["fit-prediction"])


@router.post("/api/fit-prediction", response_model=FitPredictionResponse)
def predict_fit(payload: FitPredictionRequest) -> FitPredictionResponse:
    """Predict physical fit (too_tight, good_fit, too_loose, or unavailable).

    This calculation is completely independent from virtual try-on image generation.
    """
    return default_fit_predictor.predict(payload)
