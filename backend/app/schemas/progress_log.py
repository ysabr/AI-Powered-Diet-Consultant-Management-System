"""ProgressLog-related Pydantic schemas."""

from datetime import datetime, date
from pydantic import BaseModel, Field


class ProgressLogCreate(BaseModel):
    log_date: date
    weight_kg: float | None = Field(None, ge=30, le=300)
    adhered: bool = True
    notes: str | None = Field(None, max_length=500)


class ProgressLogOut(BaseModel):
    id: int
    user_id: int
    log_date: date
    weight_kg: float | None
    adhered: bool
    notes: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class WeeklySummary(BaseModel):
    week_start: date
    week_end: date
    avg_weight: float | None
    adherence_rate: float  # 0.0 – 1.0
    total_logs: int
    weight_change: float | None  # delta from start to end of week


class AnalyticsOut(BaseModel):
    total_logs: int
    current_weight: float | None
    start_weight: float | None
    weight_change: float | None
    overall_adherence_rate: float
    weekly_summaries: list[WeeklySummary]
