from __future__ import annotations

from collections.abc import Awaitable, Callable

from agents.memory_agent import MemoryAgent

EmitFn = Callable[[str, str, str, dict | None], Awaitable[None]]


def build_browser_use_tools(task_id: str, memory_agent: MemoryAgent, emit: EmitFn):
    try:
        from browser_use import ActionResult, Tools
    except ImportError:
        return None

    tools = Tools()

    @tools.action("Remember a successful website workflow, selector, user preference, or task result")
    async def remember_workflow(kind: str, content: str) -> ActionResult:
        await memory_agent.remember(kind=kind or "workflow", content=content, metadata={"task_id": task_id})
        await emit(task_id, "memory", "Memory saved", {"kind": kind, "content": content})
        return ActionResult(extracted_content="Memory saved.", long_term_memory=content)

    @tools.action("Capture a full-page screenshot and register it with the dashboard")
    async def capture_dashboard_screenshot(browser_session) -> ActionResult:
        page = await browser_session.must_get_current_page()
        path = f"data/screenshots/{task_id}.png"
        await page.screenshot(path=path, full_page=True)
        await emit(task_id, "screenshot", "Screenshot captured", {"path": path})
        return ActionResult(extracted_content=f"Screenshot saved to {path}", attachments=[path])

    @tools.action("Ask the human operator for confirmation before a dangerous or irreversible action")
    async def ask_human_confirmation(question: str) -> ActionResult:
        await emit(task_id, "confirmation_required", question, {"question": question})
        return ActionResult(
            extracted_content=(
                "Human confirmation is required. Pause the irreversible action until the operator approves it."
            ),
            error="Awaiting human confirmation.",
        )

    return tools

