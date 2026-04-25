import json
import logging
from datetime import datetime

import numpy as np

from app.models.isolation_forest import AnomalyDetector

logger = logging.getLogger(__name__)


class AnomalyService:
    """
    Business logic layer for anomaly detection.
    Wraps the AnomalyDetector with Redis caching and deduplication.
    """

    def __init__(self, detector: AnomalyDetector, redis_client) -> None:
        self.detector = detector
        self.redis = redis_client

    # ------------------------------------------------------------------
    # Core detection
    # ------------------------------------------------------------------

    async def detect(self, equipment_id: str, sensor_data: dict) -> dict:
        """
        Run anomaly detection for a single sensor reading.

        Deduplication:
            If the same equipment already triggered an anomaly in the last
            10 minutes, the result is returned with deduplicated=True and
            no new alert is persisted.

        Caching:
            Latest sensor reading is cached in Redis for 30 seconds so the
            dashboard can poll without hitting the ML model repeatedly.
        """
        result = self.detector.predict(sensor_data)
        result["deduplicated"] = False

        if result["is_anomaly"]:
            logger.warning(
                "Anomaly detected | equipment=%s score=%.4f severity=%s",
                equipment_id,
                result["anomaly_score"],
                result["severity"],
            )

            # Deduplication check
            dedup_key = f"anomaly_dedup:{equipment_id}"
            try:
                existing = await self.redis.get(dedup_key)
                if existing:
                    logger.info("Anomaly deduplicated for equipment %s", equipment_id)
                    result["deduplicated"] = True
                    return result
                # Mark as seen for 10 minutes
                await self.redis.setex(dedup_key, 600, "1")
            except Exception as exc:
                logger.warning("Redis deduplication check failed: %s", exc)

        # Cache latest reading
        cache_payload = json.dumps(
            {
                **sensor_data,
                **result,
                "timestamp": datetime.utcnow().isoformat(),
            }
        )
        try:
            await self.redis.setex(
                f"sensor:{equipment_id}:latest",
                30,
                cache_payload,
            )
        except Exception as exc:
            logger.warning("Redis cache write failed: %s", exc)

        return result

    # ------------------------------------------------------------------
    # Latest readings
    # ------------------------------------------------------------------

    async def get_latest_readings(self) -> list[dict]:
        """
        Retrieve the most-recent cached sensor readings for all equipment.
        Returns an empty list if Redis is unavailable.
        """
        try:
            keys = await self.redis.keys("sensor:*:latest")
            if not keys:
                return []

            readings = []
            for key in keys:
                raw = await self.redis.get(key)
                if raw:
                    try:
                        readings.append(json.loads(raw))
                    except json.JSONDecodeError:
                        logger.warning("Invalid JSON in Redis key %s", key)
            return readings
        except Exception as exc:
            logger.warning("Redis read failed in get_latest_readings: %s", exc)
            return []

    # ------------------------------------------------------------------
    # Model training
    # ------------------------------------------------------------------

    async def train_model(self, historical_data: list[dict] | None = None) -> int:
        """
        (Re-)train the anomaly detector.

        Args:
            historical_data: Optional list of sensor reading dicts.
                             Falls back to synthetic data when None.

        Returns:
            Number of training samples used.
        """
        if historical_data:
            required_fields = self.detector.feature_names
            try:
                data = np.array(
                    [[d.get(f, 0.0) for f in required_fields] for d in historical_data],
                    dtype=float,
                )
            except (ValueError, TypeError) as exc:
                raise ValueError(f"Invalid historical data format: {exc}") from exc
        else:
            data = self.detector.generate_synthetic_training_data()

        self.detector.train(data)
        return data.shape[0]
