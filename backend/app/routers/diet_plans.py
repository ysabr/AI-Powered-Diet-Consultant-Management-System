"""Diet plan router – generate, list, get, status updates."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.profile import Profile
from app.models.diet_plan import DietPlan, PlanStatus
from app.schemas.diet_plan import DietPlanOut, DietPlanSummary
from app.services.ai_diet import generate_diet_plan_ai
from app.services.automation import notify_new_plan
from app.utils.security import get_current_user, require_role

router = APIRouter(prefix="/api/diet-plans", tags=["Diet Plans"])


@router.post("/generate", response_model=DietPlanOut, status_code=201)
async def generate_diet_plan(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a new AI-powered 7-day diet plan based on the user's profile."""
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Create a profile first before generating a diet plan.")

    if not profile.daily_calories:
        raise HTTPException(status_code=400, detail="Nutrition targets not computed. Update your profile.")

    # Count existing plans for versioning
    existing_count = db.query(DietPlan).filter(DietPlan.user_id == current_user.id).count()

    # Generate plan via AI (or fallback)
    result = await generate_diet_plan_ai(profile)

    plan = DietPlan(
        user_id=current_user.id,
        daily_calories=profile.daily_calories,
        protein_g=profile.protein_g,
        carbs_g=profile.carbs_g,
        fat_g=profile.fat_g,
        plan_json=result["plan"],
        rationale=result["rationale"],
        version=existing_count + 1,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)

    # Fire n8n webhook (non-blocking best-effort)
    try:
        await notify_new_plan(db, current_user, plan)
    except Exception:
        pass  # logged inside automation service

    return plan


@router.get("/", response_model=list[DietPlanSummary])
def list_my_plans(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(DietPlan)
        .filter(DietPlan.user_id == current_user.id)
        .order_by(DietPlan.created_at.desc())
        .all()
    )


@router.get("/{plan_id}", response_model=DietPlanOut)
def get_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    plan = db.query(DietPlan).filter(DietPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    # Users can only view their own; nutritionists/admin can view any
    if plan.user_id != current_user.id and current_user.role == UserRole.USER:
        raise HTTPException(status_code=403, detail="Access denied")
    return plan


@router.get("/user/{user_id}", response_model=list[DietPlanSummary])
def list_user_plans(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.NUTRITIONIST, UserRole.ADMIN)),
):
    """Nutritionists can list plans for any user."""
    return (
        db.query(DietPlan)
        .filter(DietPlan.user_id == user_id)
        .order_by(DietPlan.created_at.desc())
        .all()
    )


@router.patch("/{plan_id}/status")
def update_plan_status(
    plan_id: int,
    new_status: PlanStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.NUTRITIONIST, UserRole.ADMIN)),
):
    plan = db.query(DietPlan).filter(DietPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    plan.status = new_status
    db.commit()
    return {"message": f"Plan status updated to {new_status.value}"}
