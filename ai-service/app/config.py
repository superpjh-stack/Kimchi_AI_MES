from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Security
    internal_token: str = "dev-internal-token"

    # Redis
    redis_url: str = "redis://localhost:6379"

    # Database
    postgres_url: str = "postgresql://kkotsuni:password@localhost:5432/kkotsuni_mes"

    # Logging
    log_level: str = "debug"

    # Model settings
    model_retrain_interval_hours: int = 24
    anomaly_threshold: float = 0.02


@lru_cache()
def get_settings() -> Settings:
    return Settings()
