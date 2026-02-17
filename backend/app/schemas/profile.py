"""Profile-related Pydantic schemas."""

from datetime import datetime
from pydantic import BaseModel, Field, field_validator
from app.models.profile import Gender, ActivityLevel, HealthGoal, DietType


class ProfileCreate(BaseModel):
    age: int = Field(..., ge=13, le=120)
    gender: Gender
    height_cm: float = Field(..., ge=100, le=250)
    weight_kg: float = Field(..., ge=30, le=300)
    activity_level: ActivityLevel
    diet_type: DietType = DietType.STANDARD
    allergies: list[str] = Field(default_factory=list)
    health_goal: HealthGoal

    @field_validator("allergies")
    @classmethod
    def lowercase_allergies(cls, v: list[str]) -> list[str]:
        return [a.strip().lower() for a in v if a.strip()]


class ProfileUpdate(BaseModel):
    age: int | None = Field(None, ge=13, le=120)
    gender: Gender | None = None
    height_cm: float | None = Field(None, ge=100, le=250)
    weight_kg: float | None = Field(None, ge=30, le=300)
    activity_level: ActivityLevel | None = None
    diet_type: DietType | None = None
    allergies: list[str] | None = None
    health_goal: HealthGoal | None = None

    @field_validator("allergies")
    @classmethod
    def lowercase_allergies(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return v
        return [a.strip().lower() for a in v if a.strip()]


class ProfileOut(BaseModel):
    id: int
    user_id: int
    age: int
    gender: Gender
    height_cm: float
    weight_kg: float
    activity_level: ActivityLevel
    diet_type: DietType
    allergies: list[str]
    health_goal: HealthGoal
    bmr: float | None
    tdee: float | None
    daily_calories: float | None
    protein_g: float | None
    carbs_g: float | None
    fat_g: float | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
