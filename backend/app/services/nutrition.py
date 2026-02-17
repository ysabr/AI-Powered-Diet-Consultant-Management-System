"""Nutrition engine – BMR, TDEE, macro computation using Mifflin-St Jeor."""

from app.models.profile import Profile, Gender, ActivityLevel, HealthGoal

# Activity multipliers (Harris-Benedict / Mifflin-St Jeor convention)
ACTIVITY_MULTIPLIERS = {
    ActivityLevel.SEDENTARY: 1.2,
    ActivityLevel.LIGHTLY_ACTIVE: 1.375,
    ActivityLevel.MODERATELY_ACTIVE: 1.55,
    ActivityLevel.VERY_ACTIVE: 1.725,
    ActivityLevel.EXTRA_ACTIVE: 1.9,
}

# Goal calorie adjustments (kcal)
GOAL_ADJUSTMENTS = {
    HealthGoal.WEIGHT_LOSS: -500,       # ~0.45 kg / week loss
    HealthGoal.WEIGHT_GAIN: +400,       # lean gain
    HealthGoal.MAINTENANCE: 0,
}


def compute_bmr(gender: Gender, weight_kg: float, height_cm: float, age: int) -> float:
    """Mifflin-St Jeor equation for Basal Metabolic Rate.

    Male:   BMR = 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) + 5
    Female: BMR = 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) - 161
    """
    base = 10 * weight_kg + 6.25 * height_cm - 5 * age
    return base + 5 if gender == Gender.MALE else base - 161


def compute_tdee(bmr: float, activity_level: ActivityLevel) -> float:
    """Total Daily Energy Expenditure = BMR × activity multiplier."""
    return round(bmr * ACTIVITY_MULTIPLIERS[activity_level], 1)


def compute_daily_calories(tdee: float, goal: HealthGoal) -> float:
    """Adjust TDEE for the user's health goal with safe bounds."""
    target = tdee + GOAL_ADJUSTMENTS[goal]
    # Enforce minimum safe intake
    return max(target, 1200.0)


def compute_macros(daily_calories: float, goal: HealthGoal) -> dict:
    """Return protein / carbs / fat in grams based on goal.

    Weight loss  → higher protein (35P / 35C / 30F)
    Weight gain  → balanced       (30P / 45C / 25F)
    Maintenance  → standard       (25P / 50C / 25F)
    """
    ratios = {
        HealthGoal.WEIGHT_LOSS: (0.35, 0.35, 0.30),
        HealthGoal.WEIGHT_GAIN: (0.30, 0.45, 0.25),
        HealthGoal.MAINTENANCE: (0.25, 0.50, 0.25),
    }
    p_ratio, c_ratio, f_ratio = ratios[goal]
    return {
        "protein_g": round(daily_calories * p_ratio / 4, 1),   # 4 kcal/g
        "carbs_g":   round(daily_calories * c_ratio / 4, 1),   # 4 kcal/g
        "fat_g":     round(daily_calories * f_ratio / 9, 1),   # 9 kcal/g
    }


def calculate_nutrition_targets(profile: Profile) -> dict:
    """Master function: returns all computed nutrition targets for a profile."""
    bmr = compute_bmr(profile.gender, profile.weight_kg, profile.height_cm, profile.age)
    tdee = compute_tdee(bmr, profile.activity_level)
    daily_calories = compute_daily_calories(tdee, profile.health_goal)
    macros = compute_macros(daily_calories, profile.health_goal)
    return {
        "bmr": round(bmr, 1),
        "tdee": tdee,
        "daily_calories": round(daily_calories, 1),
        **macros,
    }
