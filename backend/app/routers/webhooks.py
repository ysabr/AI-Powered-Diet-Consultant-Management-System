"""Webhook router – endpoints that n8n (or tests) can call back into."""

from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import get_settings

settings = get_settings()
router = APIRouter(prefix="/api/webhooks", tags=["Webhooks"])


@router.post("/health")
def webhook_health():
    """Simple health-check endpoint for n8n connectivity testing."""
    return {"status": "ok", "service": "AI Diet Consultant"}


@router.post("/plan-reviewed")
def plan_reviewed_callback(payload: dict, db: Session = Depends(get_db)):
    """Callback from n8n after a nutritionist reviews a plan externally."""
    # In a production system this would update the plan status
    return {"received": True, "payload_keys": list(payload.keys())}
