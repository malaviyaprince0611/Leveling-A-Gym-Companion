"""Diet-aware lookup over the single authoritative Python food catalog."""

from __future__ import annotations

from levelup_core.data.catalogs import FOOD_CATALOG
from levelup_core.models.food import FoodCatalogEntry

SOURCE = "App reference estimate — verify your package or recipe"


def _allowed(diets: list[str], diet: str) -> bool:
    normalized = diet.strip().lower()
    if normalized in {"", "nonveg", "omnivore", "non-vegetarian"}:
        return True
    if normalized == "vegan":
        return "vegan" in diets
    if normalized in {"veg", "vegetarian"}:
        return "veg" in diets or "vegan" in diets
    return False


def _serving(food: dict) -> tuple[str, str]:
    unit = str(food.get("unit", "100g"))
    quantity = food.get("gramsPerUnit")
    if unit == "100g" or (unit == "g" and quantity == 100):
        return "100 g", "per 100 g reference serving"
    if quantity:
        serving = f"1 {unit} ({quantity:g} g)"
        return serving, f"per {serving} reference serving"
    serving = unit if unit == "100g" else f"100 {unit}" if unit == "g" else f"1 {unit}"
    return serving, f"per {serving} reference serving"


def get_food_catalog(diet: str = "") -> list[FoodCatalogEntry]:
    results = []
    for name, values in FOOD_CATALOG.items():
        if not _allowed(values.get("diet", []), diet):
            continue
        serving, basis = _serving(values)
        results.append(FoodCatalogEntry(
            name=name.replace("_", " ").title(),
            serving=serving,
            serving_basis=basis,
            protein=values.get("protein", 0),
            carbs=values.get("carbs", 0),
            calories=values.get("calories", 0),
            fat=values.get("fat", 0),
            diet=values.get("diet", []),
            source=SOURCE,
        ))
    return results


def search_foods(query: str, diet: str = "") -> list[FoodCatalogEntry]:
    needle = query.strip().casefold()
    if not needle:
        return []
    return [food for food in get_food_catalog(diet) if needle in food.name.casefold()]
