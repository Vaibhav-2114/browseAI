from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class TaskRecorder:
    """Writes replayable task events as JSONL alongside videos/traces."""

    def __init__(self, root: Path, task_id: str):
        self.path = root / task_id / "events.jsonl"
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def append(self, event_type: str, payload: dict[str, Any]) -> None:
        with self.path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps({"type": event_type, "payload": payload}, ensure_ascii=True) + "\n")

