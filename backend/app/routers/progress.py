"""Progress & analytics router – log weight/adherence, view analytics."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.progress_log import ProgressLog
from app.schemas.progress_log import ProgressLogCreate, ProgressLogOut, AnalyticsOut
from app.services.analytics import get_analytics, check_low_adherence
from app.services.automation import notify_low_adherence
from app.utils.security import get_current_user, require_role

router = APIRouter(prefix="/api/progress", tags=["Progress Tracking"])


@router.post("/", response_model=ProgressLogOut, status_code=201)
async def create_log(
    data: ProgressLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Check for duplicate date
    existing = (
        db.query(ProgressLog)
        .filter(ProgressLog.user_id == current_user.id, ProgressLog.log_date == data.log_date)
        .first()
    )
    if existing:
        # Update existing log instead
        existing.weight_kg = data.weight_kg if data.weight_kg is not None else existing.weight_kg
        existing.adhered = data.adhered
        existing.notes = data.notes if data.notes is not None else existing.notes
        db.commit()
        db.refresh(existing)
        log = existing
    else:
        log = ProgressLog(user_id=current_user.id, **data.model_dump())
        db.add(log)
        db.commit()
        db.refresh(log)

    # Check low adherence → trigger automation
    if check_low_adherence(db, current_user.id):
        try:
            await notify_low_adherence(db, current_user)
        except Exception:
            pass

    return log


@router.get("/", response_model=list[ProgressLogOut])
def list_my_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(ProgressLog)
        .filter(ProgressLog.user_id == current_user.id)
        .order_by(ProgressLog.log_date.desc())
        .all()
    )


@router.get("/analytics", response_model=AnalyticsOut)
def my_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_analytics(db, current_user.id)


@router.get("/user/{user_id}", response_model=list[ProgressLogOut])
def list_user_logs(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.NUTRITIONIST, UserRole.ADMIN)),
):
    return (
        db.query(ProgressLog)
        .filter(ProgressLog.user_id == user_id)
        .order_by(ProgressLog.log_date.desc())
        .all()
    )


@router.get("/user/{user_id}/analytics", response_model=AnalyticsOut)
def user_analytics(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.NUTRITIONIST, UserRole.ADMIN)),
):
    return get_analytics(db, user_id)
