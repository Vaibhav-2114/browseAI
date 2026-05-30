from agents.planner import PlannerAgent


def test_planner_includes_authentication_step_for_login_task():
    plan = PlannerAgent().create_plan("Login to LinkedIn and search for AI internships")
    assert any("authentication" in step.lower() for step in plan.steps)
    assert any("search" in step.lower() for step in plan.steps)


def test_planner_includes_download_step_for_pdf_task():
    plan = PlannerAgent().create_plan("Download the latest PDF report")
    assert any("download" in step.lower() for step in plan.steps)

