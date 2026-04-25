import json
import logging
from datetime import datetime

from app.models.random_forest_quality import QualityClassifier

logger = logging.getLogger(__name__)

GRADE_THRESHOLDS = {
    "ph": {"min": 4.2, "max": 4.8, "warn_min": 4.0, "warn_max": 5.0},
    "salt": {"min": 1.5, "max": 3.0, "warn_min": 1.8, "warn_max": 2.8},
    "temperature": {"min": 0.0, "max": 5.0, "warn_max": 4.0},
}


class QualityService:
    """
    Business logic layer for quality grade prediction.
    Wraps QualityClassifier with Redis caching and recommendation enrichment.
    """

    def __init__(self, classifier: QualityClassifier, redis_client) -> None:
        self.classifier = classifier
        self.redis = redis_client

    async def predict(self, lot_number: str, features: dict) -> dict:
        """
        Predict quality grade for a LOT.
        Caches result in Redis for 5 minutes to avoid redundant ML calls.
        """
        cache_key = f"quality_pred:{lot_number}"
        try:
            cached = await self.redis.get(cache_key)
            if cached:
                logger.info("Quality prediction cache hit | lot=%s", lot_number)
                data = json.loads(cached)
                data["from_cache"] = True
                return data
        except Exception as exc:
            logger.warning("Redis cache read failed: %s", exc)

        result = self.classifier.predict(features)
        result["lot_number"] = lot_number
        result["timestamp"] = datetime.utcnow().isoformat()
        result["from_cache"] = False
        result["parameter_analysis"] = self._analyze_parameters(features)

        logger.info(
            "Quality prediction | lot=%s grade=%s confidence=%.4f",
            lot_number,
            result["predicted_grade"],
            result["confidence"],
        )

        try:
            await self.redis.setex(cache_key, 300, json.dumps(result))
        except Exception as exc:
            logger.warning("Redis cache write failed: %s", exc)

        return result

    def _analyze_parameters(self, features: dict) -> list[dict]:
        """Return per-parameter status with Korean labels."""
        analysis = []

        ph = features.get("ph_level")
        if ph is not None:
            t = GRADE_THRESHOLDS["ph"]
            if t["min"] <= ph <= t["max"]:
                status, msg = "정상", f"pH {ph:.2f} — 적정 범위 ({t['min']}~{t['max']})"
            elif t["warn_min"] <= ph <= t["warn_max"]:
                status, msg = "주의", f"pH {ph:.2f} — 경계 범위, 모니터링 필요"
            else:
                status, msg = "위험", f"pH {ph:.2f} — 기준 범위 이탈, 즉시 조치 필요"
            analysis.append({"parameter": "pH", "value": ph, "unit": "pH", "status": status, "message": msg})

        salt = features.get("salt_concentration")
        if salt is not None:
            t = GRADE_THRESHOLDS["salt"]
            if t["min"] <= salt <= t["max"]:
                status, msg = "정상", f"염도 {salt:.2f}% — 적정 범위 ({t['min']}~{t['max']}%)"
            elif t["warn_min"] <= salt <= t["warn_max"]:
                status, msg = "주의", f"염도 {salt:.2f}% — 경계 범위"
            else:
                status, msg = "위험", f"염도 {salt:.2f}% — 기준 이탈, HACCP CCP-1 확인 필요"
            analysis.append({"parameter": "염도", "value": salt, "unit": "%", "status": status, "message": msg})

        temp = features.get("temperature")
        if temp is not None:
            t = GRADE_THRESHOLDS["temperature"]
            # Normal: min–warn_max (0–4°C), Caution: warn_max–max (4–5°C), Danger: >max
            if t["min"] <= temp <= t["warn_max"]:
                status, msg = "정상", f"온도 {temp:.1f}°C — 적정 냉장 온도"
            elif temp <= t["max"]:
                status, msg = "주의", f"온도 {temp:.1f}°C — 경계 온도, HACCP CCP-3 모니터링"
            else:
                status, msg = "위험", f"온도 {temp:.1f}°C — 냉장 온도 초과, 즉시 조치"
            analysis.append({"parameter": "온도", "value": temp, "unit": "°C", "status": status, "message": msg})

        return analysis

    async def get_lot_history(self, lot_number: str) -> list[dict]:
        """Retrieve past prediction results for a LOT from Redis."""
        try:
            cached = await self.redis.get(f"quality_pred:{lot_number}")
            if cached:
                return [json.loads(cached)]
        except Exception as exc:
            logger.warning("Redis read failed: %s", exc)
        return []

    async def batch_predict(self, lots: list[dict]) -> list[dict]:
        """Predict quality grades for multiple LOTs."""
        results = []
        for lot in lots:
            lot_number = lot.get("lot_number", "UNKNOWN")
            features = {k: v for k, v in lot.items() if k != "lot_number"}
            result = await self.predict(lot_number, features)
            results.append(result)
        return results

    async def retrain(self, historical_data: list[dict] | None = None) -> int:
        """Retrain the quality classifier. Returns number of training samples."""
        import numpy as np

        if historical_data:
            features = ["ph_level", "salt_concentration", "temperature", "fermentation_days", "appearance_score"]
            X = np.array([[d.get(f, 0.0) for f in features] for d in historical_data], dtype=float)
            labels = [d.get("grade", "B") for d in historical_data]
            self.classifier.train(X, labels)
            return len(X)
        else:
            X, y = self.classifier.generate_synthetic_training_data()
            self.classifier.train(X, y)
            return len(X)
