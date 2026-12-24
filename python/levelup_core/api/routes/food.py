from fastapi import APIRouter
from pydantic import BaseModel, Field

from levelup_core.services.food_db import get_food_catalog, search_foods

router = APIRouter()


class FoodSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=100)
    diet: str = Field(default="", max_length=30)


@router.get("/catalog")
async def list_food_catalog(diet: str = ""):
    catalog = get_food_catalog(diet)
    return {"catalog": catalog, "total": len(catalog), "diet": diet or "all"}

@router.post("/search")
async def search_food(request: FoodSearchRequest):
    results = search_foods(request.query, request.diet)
    return {"results": results, "total": len(results)}
