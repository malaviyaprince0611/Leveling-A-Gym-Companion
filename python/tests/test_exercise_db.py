def test_exercise_count():
    from levelup_core.services.exercise_db import get_all_exercises
    exercises = get_all_exercises()
    assert len(exercises) >= 80
