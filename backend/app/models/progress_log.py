"""ProgressLog model – daily weight and adherence tracking."""

from datetime import datetime, date
from sqlalchemy import Column, Integer, Float, String, DateTime, Date, ForeignKey, Boolean, Text
from sqlalchemy.orm import relationship

from app.database import Base


class ProgressLog(Base):
    __tablename__ = "progress_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    log_date = Column(Date, nullable=False, default=date.today)
    weight_kg = Column(Float, nullable=True)
    adhered = Column(Boolean, nullable=False, default=True)  # followed plan: yes/no
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="progress_logs")
