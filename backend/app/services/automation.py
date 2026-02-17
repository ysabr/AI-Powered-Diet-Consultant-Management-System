"""n8n / webhook automation service."""

import logging
import httpx
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.user import User
from app.models.profile import Profile
from app.models.diet_plan import DietPlan
from app.models.progress_log import ProgressLog
from app.services.analytics import check_low_adherence

logger = logging.getLogger(__name__)
settings = get_settings()


async def notify_new_plan(db: Session, user: User, plan: DietPlan):
    """Fire webhook when a new diet plan is generated → n8n creates a review task."""
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    payload = {
        "event": "new_plan_generated",
        "user_id": user.id,
        "username": user.username,
        "full_name": user.full_name,
        "plan_id": plan.id,
        "plan_title": plan.title,
        "daily_calories": plan.daily_calories,
        "protein_g": plan.protein_g,
        "carbs_g": plan.carbs_g,
        "fat_g": plan.fat_g,
        "diet_type": profile.diet_type.value if profile else None,
        "health_goal": profile.health_goal.value if profile else None,
        "allergies": profile.allergies if profile else [],
        "status": plan.status.value,
        "created_at": plan.created_at.isoformat() if plan.created_at else None,
    }
    await _fire_webhook(settings.N8N_WEBHOOK_NEW_PLAN, payload)


async def notify_low_adherence(db: Session, user: User):
    """Fire webhook when a user's adherence drops below 50% for 7 days."""
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    from app.services.analytics import get_analytics
    analytics = get_analytics(db, user.id)

    # Get latest plan
    latest_plan = (
        db.query(DietPlan)
        .filter(DietPlan.user_id == user.id)
        .order_by(DietPlan.created_at.desc())
        .first()
    )

    payload = {
        "event": "low_adherence_alert",
        "user_id": user.id,
        "username": user.username,
        "full_name": user.full_name,
        "current_weight": analytics.current_weight,
        "overall_adherence_rate": analytics.overall_adherence_rate,
        "total_logs": analytics.total_logs,
        "weight_change": analytics.weight_change,
        "health_goal": profile.health_goal.value if profile else None,
        "daily_calories": profile.daily_calories if profile else None,
        "latest_plan_id": latest_plan.id if latest_plan else None,
        "latest_plan_status": latest_plan.status.value if latest_plan else None,
        "recommendation": "Nutritionist review recommended — adherence < 50% for 7 consecutive days.",
    }
    await _fire_webhook(settings.N8N_WEBHOOK_LOW_ADHERENCE, payload)


async def _fire_webhook(url: str, payload: dict, retries: int = 3):
    """POST to a webhook URL with retry logic and failure logging."""
    for attempt in range(1, retries + 1):
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(url, json=payload)
                resp.raise_for_status()
                logger.info(f"Webhook OK [{resp.status_code}] → {url}")
                return
        except Exception as e:
            logger.warning(f"Webhook attempt {attempt}/{retries} failed for {url}: {e}")
    logger.error(f"Webhook FAILED after {retries} retries → {url} | payload keys: {list(payload.keys())}")
