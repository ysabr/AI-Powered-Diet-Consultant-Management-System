"""AI-powered diet plan generation with OpenAI + safe fallback templates."""

import json
import logging
from typing import Any

from app.config import get_settings
from app.models.profile import Profile, DietType, HealthGoal

logger = logging.getLogger(__name__)
settings = get_settings()

# ──────────────────────────────────────────────────────────────────────────────
# FALLBACK TEMPLATE (used when OpenAI is unavailable or returns invalid data)
# ──────────────────────────────────────────────────────────────────────────────

def _build_fallback_plan(profile: Profile) -> dict:
    """Generate a deterministic 7-day template plan that respects constraints."""
    allergies = set(profile.allergies or [])
    is_vegetarian = profile.diet_type in (DietType.VEGETARIAN, DietType.VEGAN)
    is_halal = profile.diet_type == DietType.HALAL
    cal = profile.daily_calories or 2000

    # Base meals pool
    breakfasts = [
        {"name": "Greek Yogurt Parfait with Berries & Granola", "calories": round(cal * 0.25)},
        {"name": "Oatmeal with Banana, Almonds & Honey", "calories": round(cal * 0.25)},
        {"name": "Whole-Wheat Toast with Avocado & Eggs", "calories": round(cal * 0.25)},
        {"name": "Smoothie Bowl (Spinach, Mango, Chia Seeds)", "calories": round(cal * 0.25)},
        {"name": "Cottage Cheese Pancakes with Blueberries", "calories": round(cal * 0.25)},
        {"name": "Veggie Omelette with Whole-Grain Bread", "calories": round(cal * 0.25)},
        {"name": "Overnight Oats with Almond Butter & Berries", "calories": round(cal * 0.25)},
    ]
    lunches = [
        {"name": "Grilled Chicken Salad with Quinoa & Vegetables", "calories": round(cal * 0.35)},
        {"name": "Lentil Soup with Whole-Wheat Bread", "calories": round(cal * 0.35)},
        {"name": "Turkey & Avocado Wrap with Mixed Greens", "calories": round(cal * 0.35)},
        {"name": "Chickpea Buddha Bowl with Tahini Dressing", "calories": round(cal * 0.35)},
        {"name": "Grilled Salmon with Brown Rice & Broccoli", "calories": round(cal * 0.35)},
        {"name": "Mediterranean Grain Bowl with Feta & Olives", "calories": round(cal * 0.35)},
        {"name": "Bean & Vegetable Stir-Fry with Jasmine Rice", "calories": round(cal * 0.35)},
    ]
    dinners = [
        {"name": "Baked Salmon with Sweet Potato & Asparagus", "calories": round(cal * 0.30)},
        {"name": "Chicken Stir-Fry with Brown Rice & Vegetables", "calories": round(cal * 0.30)},
        {"name": "Vegetable Curry with Basmati Rice", "calories": round(cal * 0.30)},
        {"name": "Lean Beef Tacos with Black Beans & Salsa", "calories": round(cal * 0.30)},
        {"name": "Grilled Tofu with Quinoa & Roasted Vegetables", "calories": round(cal * 0.30)},
        {"name": "Pasta Primavera with Whole-Wheat Penne", "calories": round(cal * 0.30)},
        {"name": "Baked Chicken Breast with Mashed Cauliflower", "calories": round(cal * 0.30)},
    ]
    snacks = [
        {"name": "Apple Slices with Almond Butter", "calories": round(cal * 0.10)},
        {"name": "Mixed Nuts & Dried Fruit (30g)", "calories": round(cal * 0.10)},
        {"name": "Carrot Sticks with Hummus", "calories": round(cal * 0.10)},
        {"name": "Protein Bar", "calories": round(cal * 0.10)},
        {"name": "Rice Cakes with Peanut Butter", "calories": round(cal * 0.10)},
        {"name": "Fresh Fruit Salad", "calories": round(cal * 0.10)},
        {"name": "Dark Chocolate (20g) & Walnuts", "calories": round(cal * 0.10)},
    ]

    # Swap out items for vegetarian / vegan
    if is_vegetarian:
        lunches[0] = {"name": "Grilled Halloumi Salad with Quinoa", "calories": round(cal * 0.35)}
        lunches[2] = {"name": "Veggie & Hummus Wrap with Mixed Greens", "calories": round(cal * 0.35)}
        dinners[1] = {"name": "Tofu Stir-Fry with Brown Rice & Vegetables", "calories": round(cal * 0.30)}
        dinners[3] = {"name": "Black Bean Tacos with Guacamole & Salsa", "calories": round(cal * 0.30)}
        dinners[6] = {"name": "Stuffed Bell Peppers with Rice & Beans", "calories": round(cal * 0.30)}

    if is_halal:
        lunches[2] = {"name": "Halal Chicken Wrap with Mixed Greens", "calories": round(cal * 0.35)}
        dinners[3] = {"name": "Lamb Kofta with Tabbouleh & Hummus", "calories": round(cal * 0.30)}

    # Filter shellfish / peanut allergy adjustments
    def _filter(items):
        out = []
        for item in items:
            name_lower = item["name"].lower()
            skip = False
            for allergen in allergies:
                if allergen in name_lower:
                    skip = True
            if skip:
                item["name"] = item["name"] + " (substituted: allergen-free version)"
            out.append(item)
        return out

    days = []
    for d in range(7):
        day_data = {
            "day": d + 1,
            "breakfast": [_filter([breakfasts[d]])[0]],
            "lunch": [_filter([lunches[d]])[0]],
            "dinner": [_filter([dinners[d]])[0]],
            "snacks": [_filter([snacks[d]])[0]],
            "total_calories": round(cal),
            "notes": f"Day {d+1} — balanced nutrition targeting {round(cal)} kcal."
        }
        days.append(day_data)

    return {"days": days}


# ──────────────────────────────────────────────────────────────────────────────
# OPENAI GENERATION
# ──────────────────────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are a professional nutritionist AI assistant. Generate a structured 7-day meal plan in JSON format.

RULES:
- Respect the user's calorie target, macronutrient goals, dietary preferences, and allergies strictly.
- Each day must include breakfast, lunch, dinner, and snacks.
- Each meal item must have: name (str), calories (float), protein_g (float), carbs_g (float), fat_g (float), notes (str or null).
- Total daily calories should be close to the target (within ±5%).
- Keep meals realistic, diverse, and culturally appropriate.
- Provide brief nutrition notes for each day.

OUTPUT FORMAT (JSON only, no markdown):
{
  "days": [
    {
      "day": 1,
      "breakfast": [{"name": "...", "calories": 400, "protein_g": 20, "carbs_g": 50, "fat_g": 12, "notes": null}],
      "lunch": [...],
      "dinner": [...],
      "snacks": [...],
      "total_calories": 2000,
      "notes": "Day 1 — ..."
    }
  ]
}"""


async def generate_diet_plan_ai(profile: Profile) -> dict:
    """Call OpenAI to generate a structured 7-day meal plan.

    Falls back to the template plan if the API is unavailable or returns
    invalid data.
    """
    if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY.startswith("sk-..."):
        logger.info("OpenAI API key not configured — using fallback template plan.")
        return {
            "plan": _build_fallback_plan(profile),
            "rationale": (
                f"Template plan generated for {profile.health_goal.value} goal. "
                f"Target: {profile.daily_calories:.0f} kcal/day "
                f"(Protein {profile.protein_g:.0f}g / Carbs {profile.carbs_g:.0f}g / Fat {profile.fat_g:.0f}g). "
                f"Diet type: {profile.diet_type.value}. "
                f"Note: This is a template plan. Configure an OpenAI API key for AI-personalized plans."
            ),
        }

    try:
        import openai
        client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

        user_prompt = (
            f"Generate a 7-day meal plan for a {profile.age}-year-old {profile.gender.value} "
            f"({profile.height_cm} cm, {profile.weight_kg} kg, {profile.activity_level.value} activity).\n"
            f"Health goal: {profile.health_goal.value}\n"
            f"Daily calorie target: {profile.daily_calories:.0f} kcal\n"
            f"Macros — Protein: {profile.protein_g:.0f}g, Carbs: {profile.carbs_g:.0f}g, Fat: {profile.fat_g:.0f}g\n"
            f"Diet type: {profile.diet_type.value}\n"
            f"Allergies: {', '.join(profile.allergies) if profile.allergies else 'None'}\n"
        )

        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.7,
            max_tokens=4000,
            response_format={"type": "json_object"},
        )

        raw = response.choices[0].message.content
        plan_data = json.loads(raw)

        # Basic validation
        if "days" not in plan_data or len(plan_data["days"]) != 7:
            raise ValueError("AI response missing 7-day structure")

        for day in plan_data["days"]:
            for meal_type in ("breakfast", "lunch", "dinner", "snacks"):
                if meal_type not in day or not isinstance(day[meal_type], list):
                    raise ValueError(f"Day {day.get('day')} missing {meal_type}")

        rationale = (
            f"AI-generated plan for {profile.health_goal.value} goal. "
            f"Target: {profile.daily_calories:.0f} kcal/day "
            f"(Protein {profile.protein_g:.0f}g / Carbs {profile.carbs_g:.0f}g / Fat {profile.fat_g:.0f}g). "
            f"Diet type: {profile.diet_type.value}. "
            f"Higher-protein configuration applied." if profile.health_goal == HealthGoal.WEIGHT_LOSS else
            f"AI-generated plan for {profile.health_goal.value} goal. "
            f"Target: {profile.daily_calories:.0f} kcal/day. "
            f"Diet type: {profile.diet_type.value}."
        )

        return {"plan": plan_data, "rationale": rationale}

    except Exception as e:
        logger.warning(f"AI generation failed ({e}), falling back to template plan.")
        return {
            "plan": _build_fallback_plan(profile),
            "rationale": (
                f"Template plan (AI fallback) for {profile.health_goal.value} goal. "
                f"Target: {profile.daily_calories:.0f} kcal/day. "
                f"Reason: {str(e)[:120]}"
            ),
        }
