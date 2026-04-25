import logging
from datetime import datetime

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)


class AnomalyDetector:
    """
    Isolation Forest-based anomaly detector for kimchi fermentation sensor data.
    Falls back to rule-based detection when the model is not yet trained.
    """

    def __init__(self, contamination: float = 0.02, n_estimators: int = 100) -> None:
        self.model = IsolationForest(
            contamination=contamination,
            n_estimators=n_estimators,
            random_state=42,
        )
        self.scaler = StandardScaler()
        self.is_trained: bool = False
        self.trained_at: datetime | None = None
        self.contamination = contamination
        self.n_estimators = n_estimators
        self.feature_names = [
            "temperature",
            "ph_level",
            "humidity",
            "pressure",
            "salt_concentration",
        ]

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    def train(self, data: np.ndarray) -> None:
        """Fit the scaler and the Isolation Forest on the provided data."""
        if data.shape[0] < 10:
            raise ValueError("Need at least 10 samples to train the model.")
        if data.shape[1] != len(self.feature_names):
            raise ValueError(
                f"Expected {len(self.feature_names)} features, got {data.shape[1]}."
            )

        scaled = self.scaler.fit_transform(data)
        self.model.fit(scaled)
        self.is_trained = True
        self.trained_at = datetime.utcnow()
        logger.info(
            "AnomalyDetector trained on %d samples at %s", data.shape[0], self.trained_at
        )

    # ------------------------------------------------------------------
    # Inference
    # ------------------------------------------------------------------

    def predict(self, features: dict) -> dict:
        """
        Returns:
            {
                is_anomaly: bool,
                anomaly_score: float,   # 0-1, higher = more anomalous
                severity: 'normal' | 'caution' | 'danger',
            }
        """
        if not self.is_trained:
            logger.warning("Model not trained — using rule-based fallback.")
            return self._rule_based_fallback(features)

        data = np.array([[features.get(f, 0.0) for f in self.feature_names]])
        scaled = self.scaler.transform(data)

        # score_samples returns the anomaly score (lower = more anomalous)
        raw_score: float = self.model.score_samples(scaled)[0]
        is_anomaly: bool = self.model.predict(scaled)[0] == -1

        # Normalise to [0, 1] — higher means more anomalous
        normalized_score = float(max(0.0, min(1.0, (-raw_score - 0.5) / 0.5)))

        severity = self._score_to_severity(normalized_score)

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": round(normalized_score, 4),
            "severity": severity,
        }

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _score_to_severity(score: float) -> str:
        if score < 0.3:
            return "normal"
        if score < 0.7:
            return "caution"
        return "danger"

    def _rule_based_fallback(self, features: dict) -> dict:
        """Simple threshold-based fallback used when the ML model is not ready."""
        temp = features.get("temperature", 20.0)
        ph = features.get("ph_level", 4.5)
        humidity = features.get("humidity", 60.0)
        salt = features.get("salt_concentration", 2.25)

        is_anomaly = (
            temp > 25.0
            or ph < 3.5
            or ph > 5.0
            or humidity > 80.0
            or salt < 1.0
            or salt > 3.5
        )

        if temp > 30.0 or ph < 3.0 or salt < 0.5:
            severity = "danger"
        elif is_anomaly:
            severity = "caution"
        else:
            severity = "normal"

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": 0.8 if is_anomaly else 0.1,
            "severity": severity,
        }

    # ------------------------------------------------------------------
    # Synthetic data
    # ------------------------------------------------------------------

    def generate_synthetic_training_data(self, n_samples: int = 1000) -> np.ndarray:
        """
        Generate realistic normal-range sensor data for initial model training.

        Normal kimchi fermentation operating ranges:
            temperature       : 18–22 °C
            ph_level          : 4.2–4.8
            humidity          : 50–70 %
            pressure          : 0.95–1.05 atm
            salt_concentration: 1.5–3.0 %
        """
        np.random.seed(42)
        normal_data = np.column_stack([
            np.random.normal(20.0, 1.5, n_samples),   # temperature
            np.random.normal(4.5, 0.2, n_samples),    # pH
            np.random.normal(60.0, 8.0, n_samples),   # humidity
            np.random.normal(1.0, 0.03, n_samples),   # pressure
            np.random.normal(2.25, 0.4, n_samples),   # salt concentration
        ])

        # Clip to realistic hard limits
        clipped = np.clip(
            normal_data,
            [15.0, 3.5, 40.0, 0.9, 1.0],
            [28.0, 5.5, 85.0, 1.1, 3.5],
        )
        return clipped

    # ------------------------------------------------------------------
    # Metadata
    # ------------------------------------------------------------------

    def status(self) -> dict:
        return {
            "is_trained": self.is_trained,
            "trained_at": self.trained_at.isoformat() if self.trained_at else None,
            "contamination": self.contamination,
            "n_estimators": self.n_estimators,
            "feature_names": self.feature_names,
        }
