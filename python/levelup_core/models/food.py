from dataclasses import dataclass
from typing import Optional, List


@dataclass
class Food:
    id: str
    name: str
    protein_per_unit: float  # protein per unit (piece, 100g, cup, glass, etc.)
    carbs_per_unit: float
    calories_per_unit: float
    fat_per_unit: float
    unit: str  # "piece", "100g", "cup", "glass", "slice", "scoop", "g"
    grams_per_unit: Optional[float] = None
    category: str = "other"  # "protein-rich", "carb-rich", "balanced", "other"
    diet: List[str] = None  # ["veg"], ["nonveg"], ["veg", "vegan"]

    def __post_init__(self):
        if self.diet is None:
            self.diet = ["veg"]


@dataclass
class FoodCatalogEntry:
    name: str
    serving: str
    serving_basis: str
    protein: int
    carbs: int
    calories: int
    fat: int
    diet: List[str]
    source: str = "App reference estimate — verify your package or recipe"