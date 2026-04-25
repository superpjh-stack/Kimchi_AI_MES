from typing import Literal

from pydantic import BaseModel, Field


class QualityPredictionInput(BaseModel):
    lot_number: str = Field(..., description="LOT number (e.g. KK-20260424-CABBAGE-001)")
    ph_level: float = Field(..., ge=0.0, le=14.0, description="pH level")
    salt_concentration: float = Field(..., ge=0.0, le=10.0, description="Salt concentration in %")
    temperature: float = Field(..., description="Fermentation temperature in °C")
    fermentation_days: int = Field(..., ge=0, description="Days of fermentation")
    appearance_score: float = Field(..., ge=1.0, le=10.0, description="Visual appearance score 1–10")


class QualityPredictionResponse(BaseModel):
    lot_number: str
    predicted_grade: Literal["A", "B", "C", "F"]
    confidence: float = Field(..., ge=0.0, le=1.0)
    recommendation: str = Field(..., description="Korean-language recommendation text")


class QualityThresholds(BaseModel):
    ph_min: float = 4.2
    ph_max: float = 4.8
    ph_unit: str = "pH"
    salt_min: float = 1.5
    salt_max: float = 3.0
    salt_unit: str = "%"
    temperature_min: float = 15.0
    temperature_max: float = 25.0
    temperature_unit: str = "°C"
    fermentation_days_min: int = 3
    fermentation_days_recommended: int = 7
    appearance_score_min: float = 6.0
    appearance_score_max: float = 10.0
