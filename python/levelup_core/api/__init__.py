from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from levelup_core.api.routes import coach, nutrition, training, exercise, food

app = FastAPI(
    title="LevelUp Core API",
    description="Python-first business logic for LevelUp Gym Companion",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:8080", "http://localhost:8080"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# Versioned API routes
app.include_router(coach.router, prefix="/api/v1/coach", tags=["coach"])
app.include_router(nutrition.router, prefix="/api/v1/nutrition", tags=["nutrition"])
app.include_router(training.router, prefix="/api/v1/training", tags=["training"])
app.include_router(exercise.router, prefix="/api/v1/exercise", tags=["exercise"])
app.include_router(food.router, prefix="/api/v1/food", tags=["food"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "levelup-core"}


@app.get("/api/version")
async def api_version():
    return {"version": "3.0.0", "api_version": "v1"}
