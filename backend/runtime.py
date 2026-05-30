from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field

from agents.executor import TaskExecutionAgent
from backend.database import Database
from backend.events import EventBus
from backend.schemas import EventType, TaskCreateRequest, TaskEvent, TaskResponse, TaskStatus
from config.settings import Settings

logger = logging.getLogger(__name__)


@dataclass(slots=True)
class TaskControl:
    cancel: asyncio.Event = field(default_factory=asyncio.Event)
    resume: asyncio.Event = field(default_factory=asyncio.Event)

    def __post_init__(self) -> None:
        self.resume.set()


class TaskManager:
    """Coordinates task persistence, execution, cancellation, and streams."""

    def __init__(self, settings: Settings, database: Database, event_bus: EventBus):
        self.settings = settings
        self.database = database
        self.event_bus = event_bus
        self._tasks: dict[str, asyncio.Task[None]] = {}
        self._controls: dict[str, TaskControl] = {}

    async def create_task(self, request: TaskCreateRequest) -> TaskResponse:
        provider = request.model.provider or self.settings.llm_provider
        model = request.model.model or self.settings.llm_model
        task = await self.database.create_task(request, provider=provider, model=model)
        await self.emit(task.id, EventType.task_created, "Task created", {"instruction": request.instruction})
        self._controls[task.id] = TaskControl()
        self._tasks[task.id] = asyncio.create_task(self._run(task.id, request), name=f"task-{task.id}")
        return task

    async def stop_task(self, task_id: str) -> None:
        control = self._controls.get(task_id)
        if control:
            control.cancel.set()
        task = self._tasks.get(task_id)
        if task and not task.done():
            task.cancel()
        await self.database.update_task(task_id, status=TaskStatus.stopped)
        await self.emit(task_id, EventType.status, "Task stopped")

    async def pause_task(self, task_id: str) -> None:
        control = self._controls.get(task_id)
        if control:
            control.resume.clear()
        await self.database.update_task(task_id, status=TaskStatus.paused)
        await self.emit(task_id, EventType.status, "Task paused")

    async def resume_task(self, task_id: str) -> None:
        control = self._controls.get(task_id)
        if control:
            control.resume.set()
        await self.database.update_task(task_id, status=TaskStatus.running)
        await self.emit(task_id, EventType.status, "Task resumed")

    async def emit(
        self,
        task_id: str,
        event_type: EventType | str,
        message: str,
        payload: dict | None = None,
    ) -> None:
        await self.event_bus.publish(
            TaskEvent(task_id=task_id, type=event_type, message=message, payload=payload or {})
        )

    async def _run(self, task_id: str, request: TaskCreateRequest) -> None:
        control = self._controls[task_id]
        agent = TaskExecutionAgent(
            settings=self.settings,
            database=self.database,
            emit=self.emit,
        )
        try:
            await self.database.update_task(task_id, status=TaskStatus.planning)
            result = await asyncio.wait_for(
                agent.run(task_id=task_id, request=request, control=control),
                timeout=self.settings.task_timeout_seconds,
            )
            if control.cancel.is_set():
                await self.database.update_task(task_id, status=TaskStatus.stopped)
                return
            await self.database.update_task(task_id, status=TaskStatus.completed, result=result)
            await self.emit(task_id, EventType.result, "Task completed", {"result": result})
        except asyncio.CancelledError:
            await self.database.update_task(task_id, status=TaskStatus.stopped)
            await self.emit(task_id, EventType.status, "Task cancelled")
        except Exception as exc:
            logger.exception("Task %s failed", task_id)
            await self.database.update_task(task_id, status=TaskStatus.failed, error=str(exc))
            await self.emit(task_id, EventType.error, "Task failed", {"error": str(exc)})
        finally:
            self._tasks.pop(task_id, None)
            self._controls.pop(task_id, None)

