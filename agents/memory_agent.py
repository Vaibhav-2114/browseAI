from __future__ import annotations

from typing import Any

from memory.sqlite_store import SQLiteMemoryStore
from memory.vector_store import VectorMemoryStore


class MemoryAgent:
    def __init__(self, sqlite_store: SQLiteMemoryStore, vector_store: VectorMemoryStore):
        self.sqlite_store = sqlite_store
        self.vector_store = vector_store

    async def recall(self, instruction: str, limit: int = 6) -> list[str]:
        sqlite_matches = await self.sqlite_store.search(instruction, limit=limit)
        vector_matches = self.vector_store.search(instruction, limit=limit)
        seen: set[str] = set()
        memories: list[str] = []
        for item in sqlite_matches:
            if self._should_include_memory(item.content) and item.content not in seen:
                seen.add(item.content)
                memories.append(item.content)
        for item in vector_matches:
            content = item.get("content", "")
            if content and self._should_include_memory(content) and content not in seen:
                seen.add(content)
                memories.append(content)
        return memories[:limit]

    async def remember(self, kind: str, content: str, metadata: dict[str, Any] | None = None) -> None:
        if kind == "task_result" and not self._should_include_memory(content):
            return
        await self.sqlite_store.add(kind=kind, content=content, metadata=metadata or {})
        self.vector_store.add(content=content, metadata=metadata or {"kind": kind})

    @staticmethod
    def _should_include_memory(content: str) -> bool:
        normalized = content.lower()
        if "no api key was provided" in normalized:
            return False
        if "model '" in normalized and "not found" in normalized:
            return False
        if "resource_exhausted" in normalized or "rate limit" in normalized:
            return False
        if "unavailable" in normalized and "gemini" in normalized:
            return False
        if "agenthistorylist(" in normalized or "actionresult(" in normalized:
            return False
        if "https://ai.google.dev/gemini-api/docs/api-key" in normalized:
            return False
        return True

