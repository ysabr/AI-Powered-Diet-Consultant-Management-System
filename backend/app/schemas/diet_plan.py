"""DietPlan-related Pydantic schemas."""

from datetime import datetime
from pydantic import BaseModel, Field
from typing import Any
from app.models.diet_plan import PlanStatus


class MealItem(BaseModel):
    name: str
    calories: float
    protein_g: float | None = None
    carbs_g: float | None = None
    fat_g: float | None = None
    notes: str | None = None


class DayMeals(BaseModel):
    day: int
    breakfast: list[MealItem]
    lunch: list[MealItem]
    dinner: list[MealItem]
    snacks: list[MealItem]
    total_calories: float | None = None
    notes: str | None = None


class DietPlanCreate(BaseModel):
    """Used when the user requests to generate a new plan."""
    pass  # auto-generated from profile


class DietPlanOut(BaseModel):
    id: int
    user_id: int
    title: str
    daily_calories: float
    protein_g: float | None
    carbs_g: float | None
    fat_g: float | None
    status: PlanStatus
    version: int
    plan_json: Any  # The full 7-day plan
    rationale: str | None
    disclaimer: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DietPlanSummary(BaseModel):
    id: int
    user_id: int
    title: str
    daily_calories: float
    status: PlanStatus
    version: int
    created_at: datetime

    model_config = {"from_attributes": True}
