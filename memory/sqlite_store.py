from __future__ import annotations

from typing import Any

from backend.database import Database
from memory.models import MemoryItem


class SQLiteMemoryStore:
    def __init__(self, database: Database):
        self.database = database

    async def add(self, kind: str, content: str, metadata: dict[str, Any] | None = None) -> str:
        return await self.database.add_memory(kind=kind, content=content, metadata=metadata or {})

    async def search(self, query: str, limit: int = 8) -> list[MemoryItem]:
        rows = await self.database.search_memory(query, limit=limit)
        return [
            MemoryItem(
                id=row["id"],
                kind=row["kind"],
                content=row["content"],
                metadata=row["metadata"],
                score=row.get("score"),
            )
            for row in rows
        ]

