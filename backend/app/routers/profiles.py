"""Profile router – CRUD + nutrition target computation."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.profile import Profile
from app.schemas.profile import ProfileCreate, ProfileUpdate, ProfileOut
from app.services.nutrition import calculate_nutrition_targets
from app.utils.security import get_current_user, require_role

router = APIRouter(prefix="/api/profiles", tags=["Profiles"])


@router.post("/", response_model=ProfileOut, status_code=201)
def create_profile(
    data: ProfileCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Profile already exists. Use PUT to update.")

    profile = Profile(user_id=current_user.id, **data.model_dump())

    # Compute nutrition targets
    db.add(profile)
    db.flush()
    targets = calculate_nutrition_targets(profile)
    for k, v in targets.items():
        setattr(profile, k, v)

    db.commit()
    db.refresh(profile)
    return profile


@router.get("/me", response_model=ProfileOut)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found. Create one first.")
    return profile


@router.put("/me", response_model=ProfileOut)
def update_my_profile(
    data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found. Create one first.")

    update_data = data.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(profile, k, v)

    # Recompute nutrition targets
    targets = calculate_nutrition_targets(profile)
    for k, v in targets.items():
        setattr(profile, k, v)

    db.commit()
    db.refresh(profile)
    return profile


@router.get("/{user_id}", response_model=ProfileOut)
def get_user_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.NUTRITIONIST, UserRole.ADMIN)),
):
    """Nutritionists can view any user's profile."""
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile
