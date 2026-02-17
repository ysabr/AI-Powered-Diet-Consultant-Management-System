"""Feedback router – nutritionist reviews and plan modifications."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.diet_plan import DietPlan, PlanStatus
from app.models.feedback import Feedback
from app.schemas.feedback import FeedbackCreate, FeedbackOut
from app.utils.security import get_current_user, require_role

router = APIRouter(prefix="/api/feedback", tags=["Feedback"])


@router.post("/", response_model=FeedbackOut, status_code=201)
def create_feedback(
    data: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.NUTRITIONIST, UserRole.ADMIN)),
):
    """Nutritionist submits feedback / revision for a diet plan."""
    plan = db.query(DietPlan).filter(DietPlan.id == data.diet_plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Diet plan not found")

    feedback = Feedback(
        diet_plan_id=data.diet_plan_id,
        nutritionist_id=current_user.id,
        comment=data.comment,
        revision_json=data.revision_json,
        rating=data.rating,
    )
    db.add(feedback)

    # Update plan status
    if data.revision_json:
        plan.status = PlanStatus.REVISED
    else:
        plan.status = PlanStatus.NUTRITIONIST_APPROVED

    db.commit()
    db.refresh(feedback)

    return FeedbackOut(
        id=feedback.id,
        diet_plan_id=feedback.diet_plan_id,
        nutritionist_id=feedback.nutritionist_id,
        comment=feedback.comment,
        revision_json=feedback.revision_json,
        rating=feedback.rating,
        created_at=feedback.created_at,
        nutritionist_name=current_user.full_name,
    )


@router.get("/plan/{plan_id}", response_model=list[FeedbackOut])
def get_feedbacks_for_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all feedback entries for a specific diet plan."""
    plan = db.query(DietPlan).filter(DietPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    # Users can view feedback on their own plans
    if plan.user_id != current_user.id and current_user.role == UserRole.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    feedbacks = (
        db.query(Feedback)
        .filter(Feedback.diet_plan_id == plan_id)
        .order_by(Feedback.created_at.desc())
        .all()
    )

    result = []
    for fb in feedbacks:
        nutritionist = db.query(User).filter(User.id == fb.nutritionist_id).first()
        result.append(FeedbackOut(
            id=fb.id,
            diet_plan_id=fb.diet_plan_id,
            nutritionist_id=fb.nutritionist_id,
            comment=fb.comment,
            revision_json=fb.revision_json,
            rating=fb.rating,
            created_at=fb.created_at,
            nutritionist_name=nutritionist.full_name if nutritionist else None,
        ))
    return result
