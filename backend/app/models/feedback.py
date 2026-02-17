"""Feedback model – nutritionist reviews and plan revisions."""

from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship

from app.database import Base


class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(Integer, primary_key=True, index=True)
    diet_plan_id = Column(Integer, ForeignKey("diet_plans.id", ondelete="CASCADE"), nullable=False)
    nutritionist_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    comment = Column(Text, nullable=False)
    revision_json = Column(JSON, nullable=True)  # Optional partial plan override
    rating = Column(Integer, nullable=True)  # 1-5 quality rating

    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    diet_plan = relationship("DietPlan", back_populates="feedbacks")
    nutritionist = relationship("User", back_populates="feedbacks_given")
