from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import memory, sessions, tasks, vault
from api.routes import settings as settings_routes
from backend.database import Database
from backend.events import EventBus
from backend.runtime import TaskManager
from config.logging import configure_logging
from config.settings import get_settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging(settings.log_level)
    database = Database(settings)
    await database.connect()
    event_bus = EventBus(database)
    manager = TaskManager(settings=settings, database=database, event_bus=event_bus)
    app.state.settings = settings
    app.state.database = database
    app.state.event_bus = event_bus
    app.state.task_manager = manager
    try:
        yield
    finally:
        await database.close()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        description="Local-first autonomous browser agent platform powered by browser-use.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_origin, "http://localhost:3000", "http://127.0.0.1:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
    app.include_router(memory.router, prefix="/api/memory", tags=["memory"])
    app.include_router(sessions.router, prefix="/api/sessions", tags=["sessions"])
    app.include_router(vault.router, prefix="/api/vault", tags=["vault"])
    app.include_router(settings_routes.router, prefix="/api/settings", tags=["settings"])

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok", "app": settings.app_name}

    return app

