from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(slots=True)
class ExecutionPlan:
    objective: str
    steps: list[str] = field(default_factory=list)


class PlannerAgent:
    """Creates a practical first plan. browser-use can update strategy during execution."""

    def create_plan(self, instruction: str, memory_hints: list[str] | None = None) -> ExecutionPlan:
        lowered = instruction.lower()
        steps = [
            "Open or navigate to the most relevant website for the task.",
            "Observe the page structure, visible text, forms, buttons, and current login state.",
        ]
        if "login" in lowered or "gmail" in lowered or "linkedin" in lowered:
            steps.append("Reuse the persistent browser session or scoped vault credentials for authentication.")
        if "search" in lowered or "find" in lowered or "read" in lowered:
            steps.append("Run the requested search or navigation and inspect the top relevant results.")
        if "fill" in lowered or "form" in lowered or "apply" in lowered:
            steps.append("Fill fields carefully, validate entries, and pause before final submission if needed.")
        if "download" in lowered or "pdf" in lowered:
            steps.append("Download the requested file and record its local path.")
        steps.extend(
            [
                "Use screenshot or OCR support if visible layout is ambiguous.",
                "Validate the outcome against the original instruction.",
                "Persist useful workflow notes and selectors to long-term memory.",
            ]
        )
        if memory_hints:
            steps.insert(2, "Apply relevant remembered preferences and site-specific workflow hints.")
        return ExecutionPlan(objective=instruction, steps=steps)

