"""Small, transparent food lookup for the Python API.

Values are reference estimates, not brand or recipe measurements. The web app's
larger catalog remains its own data source until a shared catalog is introduced.
"""

from levelup_core.models.food import FoodCatalogEntry


SOURCE = "App reference estimate — verify your package or recipe"
_FOODS = [
    FoodCatalogEntry("Paneer", "100 g", "per 100 g reference serving", 19, 2, 265, 20, ["veg"], SOURCE),
    FoodCatalogEntry("Tofu", "100 g", "per 100 g reference serving", 17, 2, 144, 9, ["veg", "vegan"], SOURCE),
    FoodCatalogEntry("Soya chunks, dry", "100 g", "per 100 g dry reference serving", 52, 33, 345, 1, ["veg", "vegan"], SOURCE),
    FoodCatalogEntry("Chana, cooked", "100 g", "per 100 g cooked reference serving", 9, 27, 164, 3, ["veg", "vegan"], SOURCE),
    FoodCatalogEntry("Oats, dry", "100 g", "per 100 g dry reference serving", 13, 68, 389, 7, ["veg", "vegan"], SOURCE),
    FoodCatalogEntry("Rice, cooked", "100 g", "per 100 g cooked reference serving", 3, 28, 130, 0, ["veg", "vegan"], SOURCE),
    FoodCatalogEntry("Egg", "1 egg (50 g)", "per 1 egg reference serving", 6, 0, 72, 5, ["nonveg"], SOURCE),
    FoodCatalogEntry("Chicken breast, cooked", "100 g", "per 100 g cooked reference serving", 31, 0, 165, 4, ["nonveg"], SOURCE),
    FoodCatalogEntry("Salmon, cooked", "100 g", "per 100 g cooked reference serving", 25, 0, 208, 13, ["nonveg"], SOURCE),
    FoodCatalogEntry("Milk", "250 ml", "per 250 ml reference serving", 8, 12, 149, 8, ["veg"], SOURCE),
    FoodCatalogEntry("Banana", "1 medium", "per medium fruit reference serving", 1, 27, 105, 0, ["veg", "vegan"], SOURCE),
]


def _allowed(food: FoodCatalogEntry, diet: str) -> bool:
    normalized = diet.strip().lower()
    if normalized in {"", "nonveg", "omnivore", "non-vegetarian"}:
        return True
    if normalized == "vegan":
        return "vegan" in food.diet
    if normalized in {"veg", "vegetarian"}:
        return "veg" in food.diet or "vegan" in food.diet
    return False


def get_food_catalog(diet: str = "") -> list[FoodCatalogEntry]:
    return [food for food in _FOODS if _allowed(food, diet)]


def search_foods(query: str, diet: str = "") -> list[FoodCatalogEntry]:
    needle = query.strip().casefold()
    if not needle:
        return []
    return [food for food in get_food_catalog(diet) if needle in food.name.casefold()]
