from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class SensorDataInput(BaseModel):
    equipment_id: str = Field(..., description="Equipment / sensor identifier")
    temperature: float | None = Field(None, description="Temperature in °C")
    ph_level: float | None = Field(None, description="pH level")
    humidity: float | None = Field(None, description="Relative humidity in %")
    pressure: float | None = Field(None, description="Atmospheric pressure in atm")
    salt_concentration: float | None = Field(None, description="Salt concentration in %")


class AnomalyDetectionResponse(BaseModel):
    equipment_id: str
    is_anomaly: bool
    anomaly_score: float = Field(..., ge=0.0, le=1.0)
    severity: Literal["normal", "caution", "danger"]
    deduplicated: bool = False
    timestamp: datetime
    sensor_data: dict


class TrainRequest(BaseModel):
    historical_data: list[dict] | None = Field(
        None,
        description=(
            "List of historical sensor readings. "
            "Each dict must contain: temperature, ph_level, humidity, "
            "pressure, salt_concentration."
        ),
    )


class TrainResponse(BaseModel):
    success: bool
    message: str
    samples_used: int


class ModelStatusResponse(BaseModel):
    is_trained: bool
    trained_at: str | None
    contamination: float
    n_estimators: int
    feature_names: list[str]
