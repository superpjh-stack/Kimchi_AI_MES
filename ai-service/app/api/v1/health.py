import logging

from fastapi import APIRouter, Depends

from app.dependencies import detector, get_redis, quality_classifier

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/health", tags=["Health"])


# ---------------------------------------------------------------------------
# GET /
# ---------------------------------------------------------------------------


@router.get("/", summary="Full health check")
async def health_check() -> dict:
    """
    Comprehensive health check.
    Reports service status, model readiness, and Redis connectivity.
    """
    # Redis probe
    redis_ok = False
    redis_detail = "unknown"
    try:
        redis_client = await get_redis()
        await redis_client.ping()
        redis_ok = True
        redis_detail = "connected"
    except Exception as exc:
        redis_detail = f"unavailable ({exc})"

    anomaly_status = detector.status()
    quality_status = quality_classifier.status()

    return {
        "status": "ok",
        "service": "꽃순이김치 AI MES — AI Service",
        "version": "1.0.0",
        "models": {
            "anomaly_detector": {
                "is_trained": anomaly_status["is_trained"],
                "trained_at": anomaly_status["trained_at"],
            },
            "quality_classifier": {
                "is_trained": quality_status["is_trained"],
                "trained_at": quality_status["trained_at"],
            },
        },
        "redis": {
            "ok": redis_ok,
            "detail": redis_detail,
        },
    }


# ---------------------------------------------------------------------------
# GET /ready
# ---------------------------------------------------------------------------


@router.get("/ready", summary="Readiness check")
async def readiness_check() -> dict:
    """
    Kubernetes-style readiness probe.
    Returns 200 only when both ML models are trained and ready to serve.
    """
    anomaly_ready = detector.is_trained
    quality_ready = quality_classifier.is_trained

    return {
        "ready": anomaly_ready and quality_ready,
        "anomaly_detector_ready": anomaly_ready,
        "quality_classifier_ready": quality_ready,
    }


# ---------------------------------------------------------------------------
# GET /live
# ---------------------------------------------------------------------------


@router.get("/live", summary="Liveness check")
async def liveness_check() -> dict:
    """
    Kubernetes-style liveness probe.
    Always returns 200 as long as the process is running.
    """
    return {"alive": True}
