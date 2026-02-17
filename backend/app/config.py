"""Application configuration loaded from environment variables."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # ── Core ──
    APP_NAME: str = "AI Diet Consultant"
    SECRET_KEY: str = "change-me-to-a-random-secret-string"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # ── Database ──
    DATABASE_URL: str = "sqlite:///./diet_consultant.db"

    # ── OpenAI ──
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    # ── n8n Webhooks ──
    N8N_WEBHOOK_NEW_PLAN: str = "http://localhost:5678/webhook/new-plan"
    N8N_WEBHOOK_LOW_ADHERENCE: str = "http://localhost:5678/webhook/low-adherence"

    # ── CORS ──
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    model_config = {"env_file": ".env", "extra": "ignore"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()
