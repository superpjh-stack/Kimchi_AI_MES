import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_quality_service, verify_internal_token
from app.schemas.quality import (
    QualityPredictionInput,
    QualityPredictionResponse,
    QualityThresholds,
)
from app.services.quality_service import QualityService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/quality", tags=["Quality Prediction"])


# ---------------------------------------------------------------------------
# POST /predict
# ---------------------------------------------------------------------------


@router.post(
    "/predict",
    response_model=QualityPredictionResponse,
    summary="Predict quality grade for a LOT",
    dependencies=[Depends(verify_internal_token)],
)
async def predict_quality(
    payload: QualityPredictionInput,
    service: QualityService = Depends(get_quality_service),
) -> QualityPredictionResponse:
    """
    Predict the quality grade (A/B/C/F) for a kimchi LOT based on
    measured fermentation parameters. Returns a Korean recommendation.
    Uses QualityService for Redis caching and parameter analysis.
    """
    features = {
        "ph_level": payload.ph_level,
        "salt_concentration": payload.salt_concentration,
        "temperature": payload.temperature,
        "fermentation_days": float(payload.fermentation_days),
        "appearance_score": payload.appearance_score,
    }

    try:
        result = await service.predict(payload.lot_number, features)
    except Exception as exc:
        logger.error("Quality prediction failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Quality prediction failed.",
        ) from exc

    return QualityPredictionResponse(
        lot_number=result["lot_number"],
        predicted_grade=result["predicted_grade"],
        confidence=result["confidence"],
        recommendation=result["recommendation"],
    )


# ---------------------------------------------------------------------------
# GET /thresholds
# ---------------------------------------------------------------------------


@router.get(
    "/thresholds",
    response_model=QualityThresholds,
    summary="Current quality thresholds",
    dependencies=[Depends(verify_internal_token)],
)
async def get_thresholds() -> QualityThresholds:
    """
    Return the quality acceptance thresholds used for kimchi inspection.
    pH target: 4.2–4.8 | Salt target: 1.5–3.0 %
    """
    return QualityThresholds()
