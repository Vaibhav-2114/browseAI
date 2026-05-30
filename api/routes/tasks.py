from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Request, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, StreamingResponse

from backend.database import Database
from backend.events import EventBus
from backend.runtime import TaskManager
from backend.schemas import ConfirmationRequest, TaskCreateRequest, TaskResponse, TaskStatus

router = APIRouter()


def get_manager(request: Request) -> TaskManager:
    return request.app.state.task_manager


def get_database(request: Request) -> Database:
    return request.app.state.database


@router.post("", response_model=TaskResponse)
async def create_task(payload: TaskCreateRequest, request: Request) -> TaskResponse:
    return await get_manager(request).create_task(payload)


@router.get("", response_model=list[TaskResponse])
async def list_tasks(request: Request, limit: int = 50) -> list[TaskResponse]:
    return await get_database(request).list_tasks(limit=limit)


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(task_id: str, request: Request) -> TaskResponse:
    task = await get_database(request).get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/{task_id}/stop")
async def stop_task(task_id: str, request: Request) -> dict[str, str]:
    await get_manager(request).stop_task(task_id)
    return {"status": "stopped"}


@router.post("/{task_id}/pause")
async def pause_task(task_id: str, request: Request) -> dict[str, str]:
    await get_manager(request).pause_task(task_id)
    return {"status": "paused"}


@router.post("/{task_id}/resume")
async def resume_task(task_id: str, request: Request) -> dict[str, str]:
    await get_manager(request).resume_task(task_id)
    return {"status": "running"}


@router.post("/{task_id}/confirm")
async def confirm_task(task_id: str, payload: ConfirmationRequest, request: Request) -> dict[str, str | bool | None]:
    await get_manager(request).emit(
        task_id,
        "confirmation",
        "Human confirmation received",
        {"approved": payload.approved, "note": payload.note},
    )
    return {"task_id": task_id, "approved": payload.approved, "note": payload.note}


@router.get("/{task_id}/events")
async def stream_events(task_id: str, request: Request, after_id: int | None = None) -> StreamingResponse:
    database: Database = request.app.state.database
    event_bus: EventBus = request.app.state.event_bus

    async def event_stream():
        for event in await database.list_events(task_id, after_id=after_id):
            yield f"data: {event.model_dump_json()}\n\n"

        async with event_bus.subscribe(task_id) as queue:
            while True:
                if await request.is_disconnected():
                    break
                event = await queue.get()
                yield f"data: {event.model_dump_json()}\n\n"
                task = await database.get_task(task_id)
                if task and task.status in {TaskStatus.completed, TaskStatus.failed, TaskStatus.stopped}:
                    break

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.websocket("/{task_id}/ws")
async def websocket_events(websocket: WebSocket, task_id: str) -> None:
    await websocket.accept()
    event_bus: EventBus = websocket.app.state.event_bus
    try:
        async with event_bus.subscribe(task_id) as queue:
            while True:
                event = await queue.get()
                await websocket.send_json(event.model_dump(mode="json"))
    except WebSocketDisconnect:
        return


@router.post("/{task_id}/files")
async def upload_task_file(task_id: str, request: Request, file: UploadFile = File(...)) -> dict[str, str]:
    settings = request.app.state.settings
    task_dir = settings.uploads_dir / task_id
    task_dir.mkdir(parents=True, exist_ok=True)
    destination = task_dir / Path(file.filename or "upload.bin").name
    with destination.open("wb") as handle:
        while chunk := await file.read(1024 * 1024):
            handle.write(chunk)
    await get_manager(request).emit(task_id, "file", "File uploaded", {"path": str(destination)})
    return {"path": str(destination)}


@router.get("/{task_id}/screenshots/latest")
async def latest_screenshot(task_id: str, request: Request) -> FileResponse:
    path = await get_database(request).latest_screenshot(task_id)
    if not path or not Path(path).exists():
        raise HTTPException(status_code=404, detail="No screenshot available")
    return FileResponse(path, media_type="image/png")


@router.get("/{task_id}/events.json")
async def events_json(task_id: str, request: Request) -> list[dict]:
    events = await get_database(request).list_events(task_id)
    return [json.loads(event.model_dump_json()) for event in events]
