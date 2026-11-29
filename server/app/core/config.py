from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Production (droplet): sqlite:////var/lib/heritage/heritage.db  (set in /etc/heritage/env)
    database_url: str = "sqlite:///./heritage.db"
    jwt_secret: str = "dev-only-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 30  # 30 days
    environment: str = "development"
    cors_origins: list[str] = []


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if s.environment == "production" and (s.jwt_secret == "dev-only-change-me" or len(s.jwt_secret) < 32):
        raise RuntimeError("JWT_SECRET must be set to a random value of at least 32 characters in production")
    return s
