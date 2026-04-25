"""
꽃순이김치 AI MES — AI Service
FastAPI application entry point.
"""
import logging
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import api_v1_router
from app.config import get_settings
from app.dependencies import detector, quality_classifier

# ---------------------------------------------------------------------------
# Logging setup
# ---------------------------------------------------------------------------

settings = get_settings()

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.DEBUG),
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan — startup / shutdown
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.

    Startup:
        - Train Isolation Forest on synthetic data (so it's ready immediately)
        - Train Random Forest quality classifier on synthetic data
    Shutdown:
        - Log clean shutdown
    """
    logger.info("=== 꽃순이김치 AI MES — AI Service starting ===")

    # ── Train Anomaly Detector ──────────────────────────────────────────────
    try:
        logger.info("Initialising AnomalyDetector (Isolation Forest)...")
        synthetic_data = detector.generate_synthetic_training_data(n_samples=1000)
        detector.train(synthetic_data)
        logger.info("AnomalyDetector ready. Trained at: %s", detector.trained_at)
    except Exception as exc:
        logger.error("AnomalyDetector training failed: %s", exc, exc_info=True)
        logger.warning("AnomalyDetector will use rule-based fallback.")

    # ── Train Quality Classifier ────────────────────────────────────────────
    try:
        logger.info("Initialising QualityClassifier (Random Forest)...")
        q_data, q_labels = quality_classifier.generate_synthetic_training_data(n_samples=2000)
        quality_classifier.train(q_data, q_labels)
        logger.info("QualityClassifier ready. Trained at: %s", quality_classifier.trained_at)
    except Exception as exc:
        logger.error("QualityClassifier training failed: %s", exc, exc_info=True)
        logger.warning("QualityClassifier will use rule-based fallback.")

    logger.info("=== Startup complete. Listening for requests. ===")

    yield  # ← application runs here

    # ── Shutdown ────────────────────────────────────────────────────────────
    logger.info("=== 꽃순이김치 AI MES — AI Service shutting down ===")


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------


def create_app() -> FastAPI:
    app = FastAPI(
        title="꽃순이김치 AI MES — AI Service",
        description=(
            "AI microservice for 평창꽃순이김치 Smart Factory MES. "
            "Provides anomaly detection (Isolation Forest), quality grade prediction "
            "(Random Forest), and production yield analytics."
        ),
        version="1.0.0",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # ── CORS ────────────────────────────────────────────────────────────────
    # Internal service — restrict to backend server origins only.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:4000", "http://backend:4000"],
        allow_credentials=False,
        allow_methods=["POST", "GET"],
        allow_headers=["Content-Type", "X-Internal-Token"],
    )

    # ── Routers ─────────────────────────────────────────────────────────────
    app.include_router(api_v1_router)

    return app


app = create_app()
