import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_anomaly_service, verify_internal_token
from app.models.isolation_forest import AnomalyDetector
from app.schemas.anomaly import (
    AnomalyDetectionResponse,
    ModelStatusResponse,
    SensorDataInput,
    TrainRequest,
    TrainResponse,
)
from app.services.anomaly_service import AnomalyService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/anomaly", tags=["Anomaly Detection"])


# ---------------------------------------------------------------------------
# POST /detect
# ---------------------------------------------------------------------------


@router.post(
    "/detect",
    response_model=AnomalyDetectionResponse,
    summary="Detect sensor anomaly",
    dependencies=[Depends(verify_internal_token)],
)
async def detect_anomaly(
    payload: SensorDataInput,
    service: AnomalyService = Depends(get_anomaly_service),
) -> AnomalyDetectionResponse:
    """
    Run Isolation Forest anomaly detection on incoming sensor data.
    Returns severity level and deduplication flag.
    """
    sensor_dict = payload.model_dump(exclude={"equipment_id"}, exclude_none=False)
    # Replace None values with 0.0 so the model always receives numeric input
    sensor_dict = {k: (v if v is not None else 0.0) for k, v in sensor_dict.items()}

    try:
        result = await service.detect(payload.equipment_id, sensor_dict)
    except Exception as exc:
        logger.error("Anomaly detection failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Anomaly detection failed.",
        ) from exc

    return AnomalyDetectionResponse(
        equipment_id=payload.equipment_id,
        is_anomaly=result["is_anomaly"],
        anomaly_score=result["anomaly_score"],
        severity=result["severity"],
        deduplicated=result.get("deduplicated", False),
        timestamp=datetime.utcnow(),
        sensor_data=sensor_dict,
    )


# ---------------------------------------------------------------------------
# POST /train
# ---------------------------------------------------------------------------


@router.post(
    "/train",
    response_model=TrainResponse,
    summary="Trigger model retraining",
    dependencies=[Depends(verify_internal_token)],
)
async def train_model(
    payload: TrainRequest,
    service: AnomalyService = Depends(get_anomaly_service),
) -> TrainResponse:
    """
    Retrain the Isolation Forest.
    Provide historical_data for real data, or omit to use synthetic data.
    """
    try:
        n_samples = await service.train_model(payload.historical_data)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.error("Model training failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Model training failed.",
        ) from exc

    source = "historical data" if payload.historical_data else "synthetic data"
    return TrainResponse(
        success=True,
        message=f"Model retrained successfully using {source}.",
        samples_used=n_samples,
    )


# ---------------------------------------------------------------------------
# GET /latest
# ---------------------------------------------------------------------------


@router.get(
    "/latest",
    summary="Latest sensor readings (cached)",
    dependencies=[Depends(verify_internal_token)],
)
async def get_latest_readings(
    service: AnomalyService = Depends(get_anomaly_service),
) -> dict:
    """
    Return the most-recent sensor readings for all equipment from Redis cache.
    Readings expire after 30 seconds of inactivity per equipment.
    """
    readings = await service.get_latest_readings()
    return {"count": len(readings), "readings": readings}


# ---------------------------------------------------------------------------
# GET /status
# ---------------------------------------------------------------------------


@router.get(
    "/status",
    response_model=ModelStatusResponse,
    summary="Model status",
    dependencies=[Depends(verify_internal_token)],
)
async def get_model_status(
    service: AnomalyService = Depends(get_anomaly_service),
) -> ModelStatusResponse:
    """Return current Isolation Forest model metadata."""
    status_dict = service.detector.status()
    return ModelStatusResponse(**status_dict)
