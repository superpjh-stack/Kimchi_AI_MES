import logging
from datetime import datetime

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder

logger = logging.getLogger(__name__)

# Grade labels in descending quality order
GRADE_LABELS = ["A", "B", "C", "F"]

# Korean recommendation messages keyed by grade
GRADE_RECOMMENDATIONS: dict[str, str] = {
    "A": (
        "최상품 등급입니다. 현재 발효 조건을 유지하시고 정상 출하 처리하십시오. "
        "pH 및 염도가 최적 범위 내에 있습니다."
    ),
    "B": (
        "양호한 품질입니다. 출하 가능하나 발효 온도와 기간을 재확인하십시오. "
        "다음 배치에서 발효 조건을 소폭 조정하면 A등급 달성이 가능합니다."
    ),
    "C": (
        "주의 필요 등급입니다. 품질관리팀의 추가 검사가 필요합니다. "
        "pH 또는 염도가 허용 범위를 벗어났을 수 있습니다. 출하 보류를 권장합니다."
    ),
    "F": (
        "불합격 등급입니다. 즉시 생산 라인을 점검하고 해당 LOT를 격리하십시오. "
        "원부자재 품질 및 발효 공정 전반을 재검토하시기 바랍니다."
    ),
}


class QualityClassifier:
    """
    RandomForest-based quality grade classifier for kimchi LOT evaluation.

    Input features:
        ph_level           – pH measurement (target 4.2–4.8)
        salt_concentration – salt % (target 1.5–3.0)
        temperature        – fermentation temperature °C
        fermentation_days  – days of fermentation
        appearance_score   – visual score 1–10

    Output:
        grade      – 'A' | 'B' | 'C' | 'F'
        confidence – float 0–1
        recommendation – Korean text
    """

    def __init__(self, n_estimators: int = 200) -> None:
        self.model = RandomForestClassifier(
            n_estimators=n_estimators,
            random_state=42,
            class_weight="balanced",
        )
        self.label_encoder = LabelEncoder()
        self.is_trained: bool = False
        self.trained_at: datetime | None = None
        self.n_estimators = n_estimators
        self.feature_names = [
            "ph_level",
            "salt_concentration",
            "temperature",
            "fermentation_days",
            "appearance_score",
        ]

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    def train(self, data: np.ndarray, labels: np.ndarray) -> None:
        """Fit the classifier."""
        if data.shape[0] < 10:
            raise ValueError("Need at least 10 samples to train.")

        encoded_labels = self.label_encoder.fit_transform(labels)
        self.model.fit(data, encoded_labels)
        self.is_trained = True
        self.trained_at = datetime.utcnow()
        logger.info(
            "QualityClassifier trained on %d samples at %s",
            data.shape[0],
            self.trained_at,
        )

    # ------------------------------------------------------------------
    # Inference
    # ------------------------------------------------------------------

    def predict(self, features: dict) -> dict:
        """
        Returns:
            {
                predicted_grade: 'A' | 'B' | 'C' | 'F',
                confidence: float,
                recommendation: str (Korean),
            }
        """
        if not self.is_trained:
            logger.warning("QualityClassifier not trained — using rule-based fallback.")
            return self._rule_based_fallback(features)

        data = np.array([[features.get(f, 0.0) for f in self.feature_names]])
        proba = self.model.predict_proba(data)[0]
        pred_idx = int(np.argmax(proba))
        confidence = float(proba[pred_idx])

        # Decode label back to grade string
        pred_encoded = np.array([pred_idx])
        grade: str = self.label_encoder.inverse_transform(pred_encoded)[0]

        return {
            "predicted_grade": grade,
            "confidence": round(confidence, 4),
            "recommendation": GRADE_RECOMMENDATIONS.get(grade, ""),
        }

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _rule_based_fallback(self, features: dict) -> dict:
        """Threshold-based fallback when the ML model is not ready."""
        ph = features.get("ph_level", 4.5)
        salt = features.get("salt_concentration", 2.25)
        temp = features.get("temperature", 20.0)
        days = features.get("fermentation_days", 7)
        appearance = features.get("appearance_score", 7.0)

        ph_ok = 4.2 <= ph <= 4.8
        salt_ok = 1.5 <= salt <= 3.0
        temp_ok = 15.0 <= temp <= 25.0
        appearance_ok = appearance >= 6.0

        failures = sum([not ph_ok, not salt_ok, not temp_ok, not appearance_ok])

        if failures == 0 and days >= 3:
            grade = "A"
        elif failures <= 1:
            grade = "B"
        elif failures <= 2:
            grade = "C"
        else:
            grade = "F"

        return {
            "predicted_grade": grade,
            "confidence": 0.75,
            "recommendation": GRADE_RECOMMENDATIONS[grade],
        }

    # ------------------------------------------------------------------
    # Synthetic data generation
    # ------------------------------------------------------------------

    def generate_synthetic_training_data(
        self, n_samples: int = 2000
    ) -> tuple[np.ndarray, np.ndarray]:
        """
        Generate labelled synthetic data representing kimchi quality grades.
        Roughly 40% A, 30% B, 20% C, 10% F.
        """
        np.random.seed(42)

        n_a = int(n_samples * 0.40)
        n_b = int(n_samples * 0.30)
        n_c = int(n_samples * 0.20)
        n_f = n_samples - n_a - n_b - n_c

        def _make(n, ph_mu, ph_s, salt_mu, salt_s, temp_mu, temp_s, days_mu, app_mu):
            return np.column_stack([
                np.random.normal(ph_mu, ph_s, n),
                np.random.normal(salt_mu, salt_s, n),
                np.random.normal(temp_mu, temp_s, n),
                np.random.randint(days_mu[0], days_mu[1] + 1, n).astype(float),
                np.clip(np.random.normal(app_mu, 0.8, n), 1, 10),
            ])

        grade_a = _make(n_a, 4.5, 0.1, 2.25, 0.2, 19.0, 1.0, (5, 14), 8.5)
        grade_b = _make(n_b, 4.55, 0.18, 2.1, 0.35, 20.0, 1.5, (3, 10), 7.0)
        grade_c = _make(n_c, 4.7, 0.25, 1.7, 0.5, 22.0, 2.0, (2, 7), 5.5)
        grade_f = _make(n_f, 5.1, 0.4, 1.2, 0.6, 26.0, 3.0, (1, 5), 3.5)

        data = np.vstack([grade_a, grade_b, grade_c, grade_f])
        labels = np.array(
            ["A"] * n_a + ["B"] * n_b + ["C"] * n_c + ["F"] * n_f
        )

        # Shuffle
        idx = np.random.permutation(len(labels))
        return data[idx], labels[idx]

    # ------------------------------------------------------------------
    # Metadata
    # ------------------------------------------------------------------

    def status(self) -> dict:
        return {
            "is_trained": self.is_trained,
            "trained_at": self.trained_at.isoformat() if self.trained_at else None,
            "n_estimators": self.n_estimators,
            "feature_names": self.feature_names,
        }
