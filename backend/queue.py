from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any


@dataclass(slots=True)
class QueueMessage:
    task_id: str
    payload: dict[str, Any]


class RedisTaskQueue:
    """Optional Redis queue for worker deployments."""

    def __init__(self, redis_url: str, queue_name: str = "vaibhav:tasks"):
        self.redis_url = redis_url
        self.queue_name = queue_name
        self._client: Any | None = None

    async def connect(self) -> None:
        try:
            import redis.asyncio as redis
        except ImportError as exc:
            raise RuntimeError("Install redis to enable VAIBHAV_USE_REDIS_QUEUE=true") from exc
        self._client = redis.from_url(self.redis_url, decode_responses=True)
        await self._client.ping()

    async def enqueue(self, message: QueueMessage) -> None:
        if self._client is None:
            await self.connect()
        await self._client.rpush(
            self.queue_name,
            json.dumps({"task_id": message.task_id, "payload": message.payload}),
        )

    async def dequeue(self, timeout: int = 5) -> QueueMessage | None:
        if self._client is None:
            await self.connect()
        result = await self._client.blpop(self.queue_name, timeout=timeout)
        if result is None:
            return None
        _, raw = result
        data = json.loads(raw)
        return QueueMessage(task_id=data["task_id"], payload=data.get("payload", {}))

