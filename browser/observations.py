from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(slots=True)
class InteractiveElement:
    index: int
    role: str
    name: str
    selector: str | None = None
    bbox: dict[str, float] | None = None


@dataclass(slots=True)
class PageObservation:
    url: str
    title: str
    text: str
    accessibility_tree: str | None = None
    screenshot_path: str | None = None
    elements: list[InteractiveElement] = field(default_factory=list)

