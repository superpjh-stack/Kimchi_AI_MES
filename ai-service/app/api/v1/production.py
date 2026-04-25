"""
Production analytics endpoints.

Provides AI-driven insights for production orders and LOT-level metrics,
including yield prediction and process efficiency analysis.
"""
import logging

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.dependencies import verify_internal_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/production", tags=["Production Analytics"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------


class ProductionInput(BaseModel):
    lot_number: str
    raw_material_weight_kg: float = Field(..., gt=0)
    fermentation_temperature: float
    fermentation_days: int = Field(..., ge=1)
    salt_ratio_percent: float = Field(..., gt=0)
    target_output_kg: float = Field(..., gt=0)


class ProductionPredictionResponse(BaseModel):
    lot_number: str
    predicted_yield_kg: float
    predicted_yield_ratio: float  # 0–1
    efficiency_rating: str        # 'excellent' | 'good' | 'fair' | 'poor'
    notes: str


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post(
    "/predict-yield",
    response_model=ProductionPredictionResponse,
    summary="Predict production yield for a LOT",
    dependencies=[Depends(verify_internal_token)],
)
async def predict_yield(payload: ProductionInput) -> ProductionPredictionResponse:
    """
    Estimate the expected yield and efficiency rating for a production LOT.
    Uses a rule-based model (ML model integration planned for Phase 2).
    """
    # Simplified rule-based yield model
    # Base yield ratio decreases with higher temperature and longer days beyond optimal
    base_ratio = 0.88

    temp_penalty = max(0.0, (payload.fermentation_temperature - 22.0) * 0.01)
    day_bonus = min(0.05, max(0.0, (payload.fermentation_days - 5) * 0.005))
    salt_penalty = abs(payload.salt_ratio_percent - 2.25) * 0.02

    yield_ratio = max(0.5, min(0.98, base_ratio - temp_penalty + day_bonus - salt_penalty))
    predicted_yield = round(payload.raw_material_weight_kg * yield_ratio, 2)

    if yield_ratio >= 0.90:
        efficiency_rating = "excellent"
        notes = "생산 효율이 매우 우수합니다. 현재 공정 조건을 유지하십시오."
    elif yield_ratio >= 0.82:
        efficiency_rating = "good"
        notes = "생산 효율이 양호합니다. 발효 온도를 20–22°C로 유지하면 더 개선될 수 있습니다."
    elif yield_ratio >= 0.70:
        efficiency_rating = "fair"
        notes = "생산 효율이 보통 수준입니다. 염도 비율과 발효 온도를 재검토하십시오."
    else:
        efficiency_rating = "poor"
        notes = "생산 효율이 낮습니다. 공정 전반을 점검하고 원부자재 품질을 확인하십시오."

    logger.info(
        "Yield prediction | lot=%s ratio=%.4f efficiency=%s",
        payload.lot_number,
        yield_ratio,
        efficiency_rating,
    )

    return ProductionPredictionResponse(
        lot_number=payload.lot_number,
        predicted_yield_kg=predicted_yield,
        predicted_yield_ratio=round(yield_ratio, 4),
        efficiency_rating=efficiency_rating,
        notes=notes,
    )


@router.get(
    "/efficiency-summary",
    summary="Production efficiency summary",
    dependencies=[Depends(verify_internal_token)],
)
async def efficiency_summary() -> dict:
    """
    Return benchmark efficiency ranges for the kimchi production process.
    """
    return {
        "benchmarks": {
            "excellent": {"yield_ratio_min": 0.90, "description": "최상 효율 (90% 이상 수율)"},
            "good": {"yield_ratio_min": 0.82, "description": "양호 효율 (82–90% 수율)"},
            "fair": {"yield_ratio_min": 0.70, "description": "보통 효율 (70–82% 수율)"},
            "poor": {"yield_ratio_min": 0.0, "description": "불량 효율 (70% 미만 수율)"},
        },
        "optimal_conditions": {
            "temperature_celsius": {"min": 18, "max": 22, "ideal": 20},
            "fermentation_days": {"min": 5, "max": 14, "ideal": 7},
            "salt_ratio_percent": {"min": 1.5, "max": 3.0, "ideal": 2.25},
        },
    }
