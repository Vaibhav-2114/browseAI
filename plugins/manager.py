from __future__ import annotations

import importlib
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(slots=True)
class PluginSpec:
    id: str
    name: str
    module: str
    description: str = ""
    enabled: bool = True


class PluginManager:
    """Discovers plugins from plugins/*/plugin.json."""

    def __init__(self, root: Path):
        self.root = root
        self.specs: list[PluginSpec] = []

    def discover(self) -> list[PluginSpec]:
        self.specs = []
        for manifest in self.root.glob("*/plugin.json"):
            data = json.loads(manifest.read_text(encoding="utf-8"))
            self.specs.append(
                PluginSpec(
                    id=data["id"],
                    name=data.get("name", data["id"]),
                    module=data["module"],
                    description=data.get("description", ""),
                    enabled=data.get("enabled", True),
                )
            )
        return self.specs

    def load(self) -> list[Any]:
        loaded = []
        for spec in self.discover():
            if spec.enabled:
                loaded.append(importlib.import_module(spec.module))
        return loaded

