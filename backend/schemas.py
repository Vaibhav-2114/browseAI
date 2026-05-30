from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field


class TaskStatus(StrEnum):
    queued = "queued"
    planning = "planning"
    running = "running"
    paused = "paused"
    completed = "completed"
    failed = "failed"
    stopped = "stopped"
    awaiting_confirmation = "awaiting_confirmation"


class EventType(StrEnum):
    task_created = "task_created"
    plan = "plan"
    observation = "observation"
    action = "action"
    browser = "browser"
    memory = "memory"
    recovery = "recovery"
    screenshot = "screenshot"
    reasoning = "reasoning"
    status = "status"
    error = "error"
    result = "result"


class BrowserOptions(BaseModel):
    headless: bool | None = None
    use_system_chrome: bool | None = None
    profile_directory: str | None = None
    session_id: str = "default"
    allowed_domains: list[str] = Field(default_factory=list)
    blocked_domains: list[str] = Field(default_factory=list)
    available_file_paths: list[str] = Field(default_factory=list)
    record_video: bool = True
    keep_alive: bool = True


class ModelOptions(BaseModel):
    provider: Literal["browser_use", "openai", "gemini", "anthropic", "ollama", "deepseek"] | str | None = None
    model: str | None = None
    use_vision: bool | Literal["auto"] | None = None
    temperature: float | None = None


class TaskCreateRequest(BaseModel):
    instruction: str = Field(..., min_length=3)
    browser: BrowserOptions = Field(default_factory=BrowserOptions)
    model: ModelOptions = Field(default_factory=ModelOptions)
    metadata: dict[str, Any] = Field(default_factory=dict)


class TaskResponse(BaseModel):
    id: str
    instruction: str
    status: TaskStatus
    provider: str
    model: str
    created_at: datetime
    updated_at: datetime
    result: str | None = None
    error: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class TaskEvent(BaseModel):
    id: int | None = None
    task_id: str
    type: EventType | str
    message: str
    payload: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class MemoryRecord(BaseModel):
    id: str
    kind: str
    content: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    score: float | None = None
    created_at: datetime | None = None


class CredentialCreate(BaseModel):
    name: str
    domain: str
    username: str | None = None
    password: str | None = None
    totp_secret: str | None = None
    notes: str | None = None


class CredentialPublic(BaseModel):
    id: str
    name: str
    domain: str
    username: str | None = None
    has_password: bool
    has_totp: bool
    created_at: datetime | None = None


class ConfirmationRequest(BaseModel):
    approved: bool
    note: str | None = None
