"""Analytics service – adherence rate, weight trends, weekly summaries."""

from datetime import date, timedelta
from collections import defaultdict
from sqlalchemy.orm import Session

from app.models.progress_log import ProgressLog
from app.schemas.progress_log import WeeklySummary, AnalyticsOut


def get_analytics(db: Session, user_id: int) -> AnalyticsOut:
    logs = (
        db.query(ProgressLog)
        .filter(ProgressLog.user_id == user_id)
        .order_by(ProgressLog.log_date.asc())
        .all()
    )

    if not logs:
        return AnalyticsOut(
            total_logs=0,
            current_weight=None,
            start_weight=None,
            weight_change=None,
            overall_adherence_rate=0.0,
            weekly_summaries=[],
        )

    total = len(logs)
    adhered_count = sum(1 for l in logs if l.adhered)
    overall_adherence = adhered_count / total if total else 0.0

    weights_with_value = [l for l in logs if l.weight_kg is not None]
    start_weight = weights_with_value[0].weight_kg if weights_with_value else None
    current_weight = weights_with_value[-1].weight_kg if weights_with_value else None
    weight_change = round(current_weight - start_weight, 2) if start_weight and current_weight else None

    # Build weekly summaries
    weeks: dict[date, list[ProgressLog]] = defaultdict(list)
    for l in logs:
        # ISO week start (Monday)
        week_start = l.log_date - timedelta(days=l.log_date.weekday())
        weeks[week_start].append(l)

    weekly_summaries = []
    for ws in sorted(weeks.keys()):
        wlogs = weeks[ws]
        we = ws + timedelta(days=6)
        w_weights = [l.weight_kg for l in wlogs if l.weight_kg is not None]
        w_adhered = sum(1 for l in wlogs if l.adhered)
        avg_w = round(sum(w_weights) / len(w_weights), 2) if w_weights else None
        w_change = round(w_weights[-1] - w_weights[0], 2) if len(w_weights) >= 2 else None

        weekly_summaries.append(WeeklySummary(
            week_start=ws,
            week_end=we,
            avg_weight=avg_w,
            adherence_rate=round(w_adhered / len(wlogs), 2) if wlogs else 0,
            total_logs=len(wlogs),
            weight_change=w_change,
        ))

    return AnalyticsOut(
        total_logs=total,
        current_weight=current_weight,
        start_weight=start_weight,
        weight_change=weight_change,
        overall_adherence_rate=round(overall_adherence, 3),
        weekly_summaries=weekly_summaries,
    )


def check_low_adherence(db: Session, user_id: int, days: int = 7, threshold: float = 0.5) -> bool:
    """Return True if adherence over the last `days` is below `threshold`."""
    cutoff = date.today() - timedelta(days=days)
    logs = (
        db.query(ProgressLog)
        .filter(ProgressLog.user_id == user_id, ProgressLog.log_date >= cutoff)
        .all()
    )
    if not logs:
        return False
    adherence_rate = sum(1 for l in logs if l.adhered) / len(logs)
    return adherence_rate < threshold
