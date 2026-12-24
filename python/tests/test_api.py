from fastapi.testclient import TestClient

from levelup_core.api import app


client = TestClient(app)


ADULT = {
    "age": 25,
    "gender": "Male",
    "height": 175,
    "weight": 75,
    "goal": "Build Muscle",
    "activityLevel": "Intermediate",
    "dietType": "vegan",
    "gymFrequency": 4,
    "proteinGoal": 120,
    "name": "Alex",
}


def test_coach_chat_returns_actionable_exercise_steps_and_handles_follow_up():
    first = client.post("/api/v1/coach/chat", json={
        "user_profile": ADULT,
        "message": "How do I perform a dead bug?",
    })
    assert first.status_code == 200
    payload = first.json()
    assert "opposite arm and leg" in payload["response"]
    assert payload["reasoning"]

    follow_up = client.post("/api/v1/coach/chat", json={
        "user_profile": ADULT,
        "message": "more",
        "chat_history": [
            {"role": "user", "content": "How do I perform a dead bug?"},
            {"role": "assistant", "content": payload["response"]},
        ],
    })
    assert follow_up.status_code == 200
    assert "A little more on that" in follow_up.json()["response"]


def test_nutrition_endpoints_match_service_signatures_and_block_unsafe_targets():
    goal = client.post("/api/v1/nutrition/calorie-goal", json={"profile": ADULT, "mode": "surplus"})
    protein = client.post("/api/v1/nutrition/protein-goal", json={"profile": ADULT})
    macros = client.post("/api/v1/nutrition/macros", json={"calories": 2600, "weight_kg": 75, "protein_per_kg": 1.6, "goal": "muscle_gain"})
    assert goal.status_code == 200 and goal.json()["calorie_goal"] > 0
    assert protein.status_code == 200 and protein.json()["protein_goal"] == 120
    assert macros.status_code == 200 and macros.json()["protein"] == 120

    teen = {**ADULT, "age": 16}
    teen_calories = client.post("/api/v1/nutrition/calorie-goal", json={"profile": teen})
    teen_protein = client.post("/api/v1/nutrition/protein-goal", json={"profile": teen})
    assert teen_calories.status_code == 200 and teen_calories.json()["calorie_goal"] is None
    assert teen_protein.status_code == 200 and teen_protein.json()["protein_goal"] is None
    assert "under 18" in teen_calories.json()["block_reason"]


def test_training_routes_accept_profile_body_and_preserve_zero_days():
    result = client.post("/api/v1/training/days", json={"profile": ADULT, "frequency": 0})
    assert result.status_code == 200
    assert result.json() == {"days": [], "count": 0}
    mode = client.post("/api/v1/training/mode", json={"profile": ADULT})
    assert mode.status_code == 200
    assert mode.json()["mode"] == "upper_lower"


def test_food_catalog_and_search_apply_diet_filters_and_show_serving_basis():
    vegan = client.get("/api/v1/food/catalog", params={"diet": "vegan"})
    search = client.post("/api/v1/food/search", json={"query": "paneer", "diet": "veg"})
    assert vegan.status_code == 200
    vegan_foods = vegan.json()["catalog"]
    assert any(food["name"] == "Tofu" for food in vegan_foods)
    assert not any(food["name"] in {"Egg", "Chicken breast, cooked"} for food in vegan_foods)
    assert all(food["serving_basis"] for food in vegan_foods)
    assert search.status_code == 200
    assert search.json()["results"][0]["name"] == "Paneer"


def test_api_analysis_and_response_validation_are_usable():
    analysis = client.post("/api/v1/coach/analyze", json={"user_profile": ADULT, "user_state": {}})
    plan = client.post("/api/v1/coach/plan", json={"user_profile": ADULT, "user_state": {}})
    validation = client.post("/api/v1/coach/validate", json={"response": "Use a controlled range and stop if you feel sharp pain."})
    assert analysis.status_code == 200 and "analysis" in analysis.json()
    assert plan.status_code == 200
    assert all(day["exercises"] for day in plan.json()["workoutPlan"])
    assert validation.status_code == 200 and validation.json()["valid"] is True


def test_home_plan_does_not_recommend_equipment_exercises():
    home_profile = {**ADULT, "trainingMode": "home", "activityLevel": "Beginner"}
    plan = client.post("/api/v1/coach/plan", json={"user_profile": home_profile, "user_state": {}})
    assert plan.status_code == 200
    equipment = {exercise["equipment"] for day in plan.json()["workoutPlan"] for exercise in day["exercises"]}
    assert equipment <= {"bodyweight", "none"}


def test_coach_api_does_not_return_internal_exception_details(monkeypatch):
    from levelup_core.api.routes import coach

    def fail_with_secret(_profile, _state, _message, **_kwargs):
        raise RuntimeError("internal provider token must not reach the client")

    monkeypatch.setattr(coach, "get_ai_response", fail_with_secret)
    response = client.post("/api/v1/coach/chat", json={"message": "hello"})
    assert response.status_code == 500
    assert response.json()["detail"] == "Coach request failed. Please try again."
    assert "internal provider token" not in response.text
