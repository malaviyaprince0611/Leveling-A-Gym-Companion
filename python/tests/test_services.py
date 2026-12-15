
from levelup_core.services.nutrition import get_daily_calorie_goal
from levelup_core.models.user import UserProfile

def test_calorie_goal():
    profile = UserProfile(age=30, height=175.0, weight=75.0, gender="male", activityLevel="Intermediate", goal="Maintain")
    goal = get_daily_calorie_goal(profile)
    assert isinstance(goal, int)
    assert 2000 < goal < 3000
