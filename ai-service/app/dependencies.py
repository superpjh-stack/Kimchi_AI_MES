import logging

import redis.asyncio as aioredis
from fastapi import Header, HTTPException, status

from app.config import get_settings
from app.models.isolation_forest import AnomalyDetector
from app.models.random_forest_quality import QualityClassifier
from app.services.anomaly_service import AnomalyService
from app.services.chat_service import ChatService
from app.services.quality_service import QualityService

logger = logging.getLogger(__name__)

settings = get_settings()

# ---------------------------------------------------------------------------
# Singletons — created once at import time, shared across requests
# ---------------------------------------------------------------------------

detector = AnomalyDetector(contamination=settings.anomaly_threshold)
quality_classifier = QualityClassifier()

_redis_client: aioredis.Redis | None = None


def _get_redis_client() -> aioredis.Redis | None:
    """Return (or lazily create) the async Redis client."""
    global _redis_client
    if _redis_client is None:
        try:
            _redis_client = aioredis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
            )
        except Exception as exc:
            logger.warning("Redis client creation failed: %s", exc)
    return _redis_client


# ---------------------------------------------------------------------------
# FastAPI dependency functions
# ---------------------------------------------------------------------------


async def verify_internal_token(
    x_internal_token: str = Header(..., alias="X-Internal-Token"),
) -> None:
    """Validate the internal service-to-service token."""
    if x_internal_token != settings.internal_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal token.",
        )


class _NullRedis:
    """
    No-op Redis stub used when the real Redis is unavailable.
    All operations silently succeed / return None.
    """

    async def get(self, *_a, **_kw):
        return None

    async def setex(self, *_a, **_kw):
        return None

    async def keys(self, *_a, **_kw):
        return []

    async def rpush(self, *_a, **_kw):
        return 0

    async def lrange(self, *_a, **_kw):
        return []

    async def expire(self, *_a, **_kw):
        return 0

    async def ping(self):
        raise ConnectionError("Redis unavailable (NullRedis)")


async def get_redis():
    """Return the Redis client, or a no-op stub when Redis is down."""
    client = _get_redis_client()
    if client is None:
        return _NullRedis()
    try:
        await client.ping()
        return client
    except Exception as exc:
        logger.warning("Redis ping failed — using NullRedis: %s", exc)
        return _NullRedis()


async def get_anomaly_service() -> AnomalyService:
    """Dependency: AnomalyService with shared detector and Redis client."""
    redis_client = await get_redis()
    return AnomalyService(detector=detector, redis_client=redis_client)


async def get_quality_classifier() -> QualityClassifier:
    """Dependency: shared QualityClassifier singleton."""
    return quality_classifier


async def get_quality_service() -> QualityService:
    """Dependency: QualityService with shared classifier and Redis client."""
    redis_client = await get_redis()
    return QualityService(classifier=quality_classifier, redis_client=redis_client)


async def get_chat_service() -> ChatService:
    """Dependency: ChatService with Redis for history storage."""
    redis_client = await get_redis()
    return ChatService(redis_client=redis_client)
