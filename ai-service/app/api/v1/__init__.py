from fastapi import APIRouter

from .anomaly import router as anomaly_router
from .chat import router as chat_router
from .health import router as health_router
from .production import router as production_router
from .quality import router as quality_router

# Aggregate all v1 routers under /api/v1
api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(anomaly_router)
api_v1_router.include_router(quality_router)
api_v1_router.include_router(production_router)
api_v1_router.include_router(chat_router)
api_v1_router.include_router(health_router)

__all__ = ["api_v1_router"]
