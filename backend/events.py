from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from backend.database import Database
from backend.schemas import TaskEvent


class EventBus:
    """In-process pub/sub for task log streaming."""

    def __init__(self, database: Database):
        self.database = database
        self._subscribers: dict[str, set[asyncio.Queue[TaskEvent]]] = {}
        self._lock = asyncio.Lock()

    async def publish(self, event: TaskEvent) -> TaskEvent:
        saved = await self.database.append_event(event)
        async with self._lock:
            queues = list(self._subscribers.get(event.task_id, set()))
        for queue in queues:
            queue.put_nowait(saved)
        return saved

    @asynccontextmanager
    async def subscribe(self, task_id: str) -> AsyncIterator[asyncio.Queue[TaskEvent]]:
        queue: asyncio.Queue[TaskEvent] = asyncio.Queue(maxsize=200)
        async with self._lock:
            self._subscribers.setdefault(task_id, set()).add(queue)
        try:
            yield queue
        finally:
            async with self._lock:
                subscribers = self._subscribers.get(task_id)
                if subscribers:
                    subscribers.discard(queue)
                    if not subscribers:
                        self._subscribers.pop(task_id, None)

