from __future__ import annotations

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from backend.schemas import MemoryRecord

router = APIRouter()


class MemoryCreate(BaseModel):
    kind: str = "note"
    content: str
    metadata: dict = Field(default_factory=dict)


@router.get("", response_model=list[MemoryRecord])
async def search_memory(request: Request, q: str = "", limit: int = 20) -> list[MemoryRecord]:
    rows = await request.app.state.database.search_memory(q, limit=limit)
    return [MemoryRecord(**row) for row in rows]


@router.post("", response_model=MemoryRecord)
async def create_memory(payload: MemoryCreate, request: Request) -> MemoryRecord:
    memory_id = await request.app.state.database.add_memory(
        kind=payload.kind,
        content=payload.content,
        metadata=payload.metadata,
    )
    rows = await request.app.state.database.search_memory(payload.content, limit=1)
    if rows:
        return MemoryRecord(**rows[0])
    return MemoryRecord(id=memory_id, kind=payload.kind, content=payload.content, metadata=payload.metadata)


@router.delete("/{memory_id}")
async def delete_memory(memory_id: str, request: Request) -> dict[str, str]:
    await request.app.state.database.delete_memory(memory_id)
    return {"status": "deleted"}
