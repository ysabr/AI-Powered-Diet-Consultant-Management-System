"""Feedback-related Pydantic schemas."""

from datetime import datetime
from pydantic import BaseModel, Field
from typing import Any


class FeedbackCreate(BaseModel):
    diet_plan_id: int
    comment: str = Field(..., min_length=5, max_length=2000)
    revision_json: Any | None = None
    rating: int | None = Field(None, ge=1, le=5)


class FeedbackOut(BaseModel):
    id: int
    diet_plan_id: int
    nutritionist_id: int
    comment: str
    revision_json: Any | None
    rating: int | None
    created_at: datetime
    nutritionist_name: str | None = None

    model_config = {"from_attributes": True}
