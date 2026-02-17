"""Profile model – demographics, preferences, health goals."""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, Float, String, DateTime, ForeignKey,
    Enum as SAEnum, JSON
)
from sqlalchemy.orm import relationship
import enum

from app.database import Base


class Gender(str, enum.Enum):
    MALE = "male"
    FEMALE = "female"


class ActivityLevel(str, enum.Enum):
    SEDENTARY = "sedentary"           # x1.2
    LIGHTLY_ACTIVE = "lightly_active"  # x1.375
    MODERATELY_ACTIVE = "moderately_active"  # x1.55
    VERY_ACTIVE = "very_active"        # x1.725
    EXTRA_ACTIVE = "extra_active"      # x1.9


class HealthGoal(str, enum.Enum):
    WEIGHT_LOSS = "weight_loss"
    WEIGHT_GAIN = "weight_gain"
    MAINTENANCE = "maintenance"


class DietType(str, enum.Enum):
    STANDARD = "standard"
    VEGETARIAN = "vegetarian"
    VEGAN = "vegan"
    HALAL = "halal"
    KETO = "keto"
    MEDITERRANEAN = "mediterranean"


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    # Demographics
    age = Column(Integer, nullable=False)
    gender = Column(SAEnum(Gender), nullable=False)
    height_cm = Column(Float, nullable=False)  # centimeters
    weight_kg = Column(Float, nullable=False)  # kilograms

    # Lifestyle & preferences
    activity_level = Column(SAEnum(ActivityLevel), nullable=False)
    diet_type = Column(SAEnum(DietType), default=DietType.STANDARD, nullable=False)
    allergies = Column(JSON, default=list)  # ["peanuts", "shellfish", ...]
    health_goal = Column(SAEnum(HealthGoal), nullable=False)

    # Computed nutrition targets (set by the nutrition engine)
    bmr = Column(Float, nullable=True)
    tdee = Column(Float, nullable=True)
    daily_calories = Column(Float, nullable=True)
    protein_g = Column(Float, nullable=True)
    carbs_g = Column(Float, nullable=True)
    fat_g = Column(Float, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="profile")
