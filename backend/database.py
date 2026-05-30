from __future__ import annotations

import json
import re
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import aiosqlite

from backend.schemas import TaskCreateRequest, TaskEvent, TaskResponse, TaskStatus
from config.settings import Settings


def utcnow() -> str:
    return datetime.now(UTC).isoformat()


def enum_value(value: Any) -> str:
    return value.value if hasattr(value, "value") else str(value)


def _fts_query(query: str) -> str:
    """Build a safe FTS5 MATCH expression from free-form user text."""
    tokens = re.findall(r"[\w]+", query, flags=re.UNICODE)
    if not tokens:
        return ""
    return " OR ".join(f'"{token}"' for token in tokens[:24])


class Database:
    """Small async SQLite persistence layer."""

    def __init__(self, settings: Settings):
        self.settings = settings
        self._conn: aiosqlite.Connection | None = None

    @property
    def conn(self) -> aiosqlite.Connection:
        if self._conn is None:
            raise RuntimeError("Database is not connected")
        return self._conn

    async def connect(self) -> None:
        Path(self.settings.sqlite_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = await aiosqlite.connect(self.settings.sqlite_path)
        self._conn.row_factory = aiosqlite.Row
        await self.conn.execute("PRAGMA journal_mode=WAL")
        await self.conn.execute("PRAGMA foreign_keys=ON")
        await self.init_schema()

    async def close(self) -> None:
        if self._conn:
            await self._conn.close()
            self._conn = None

    async def init_schema(self) -> None:
        await self.conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS tasks (
                id TEXT PRIMARY KEY,
                instruction TEXT NOT NULL,
                status TEXT NOT NULL,
                provider TEXT NOT NULL,
                model TEXT NOT NULL,
                options_json TEXT NOT NULL,
                metadata_json TEXT NOT NULL,
                result TEXT,
                error TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS task_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                task_id TEXT NOT NULL,
                type TEXT NOT NULL,
                message TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_task_events_task_id
                ON task_events(task_id, id);

            CREATE TABLE IF NOT EXISTS memory_records (
                id TEXT PRIMARY KEY,
                kind TEXT NOT NULL,
                content TEXT NOT NULL,
                metadata_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts
                USING fts5(id UNINDEXED, kind, content);

            CREATE TABLE IF NOT EXISTS credentials (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                domain TEXT NOT NULL,
                username TEXT,
                encrypted_payload TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS screenshots (
                id TEXT PRIMARY KEY,
                task_id TEXT NOT NULL,
                path TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
            );
            """
        )
        await self.conn.commit()

    async def create_task(self, request: TaskCreateRequest, provider: str, model: str) -> TaskResponse:
        task_id = str(uuid.uuid4())
        now = utcnow()
        options = {"browser": request.browser.model_dump(), "model": request.model.model_dump()}
        await self.conn.execute(
            """
            INSERT INTO tasks
                (id, instruction, status, provider, model, options_json, metadata_json,
                 created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                task_id,
                request.instruction,
                TaskStatus.queued.value,
                provider,
                model,
                json.dumps(options),
                json.dumps(request.metadata),
                now,
                now,
            ),
        )
        await self.conn.commit()
        return await self.get_task(task_id)  # type: ignore[return-value]

    async def get_task(self, task_id: str) -> TaskResponse | None:
        cursor = await self.conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        row = await cursor.fetchone()
        return self._task_from_row(row) if row else None

    async def list_tasks(self, limit: int = 50) -> list[TaskResponse]:
        cursor = await self.conn.execute(
            "SELECT * FROM tasks ORDER BY created_at DESC LIMIT ?",
            (limit,),
        )
        return [self._task_from_row(row) for row in await cursor.fetchall()]

    async def update_task(
        self,
        task_id: str,
        *,
        status: TaskStatus | str | None = None,
        result: str | None = None,
        error: str | None = None,
    ) -> None:
        fields: list[str] = ["updated_at = ?"]
        values: list[Any] = [utcnow()]
        if status is not None:
            fields.append("status = ?")
            values.append(status.value if isinstance(status, TaskStatus) else status)
        if result is not None:
            fields.append("result = ?")
            values.append(result)
        if error is not None:
            fields.append("error = ?")
            values.append(error)
        values.append(task_id)
        await self.conn.execute(f"UPDATE tasks SET {', '.join(fields)} WHERE id = ?", values)
        await self.conn.commit()

    async def append_event(self, event: TaskEvent) -> TaskEvent:
        cursor = await self.conn.execute(
            """
            INSERT INTO task_events (task_id, type, message, payload_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                event.task_id,
                enum_value(event.type),
                event.message,
                json.dumps(event.payload),
                event.created_at.isoformat(),
            ),
        )
        await self.conn.commit()
        event.id = cursor.lastrowid
        return event

    async def list_events(self, task_id: str, after_id: int | None = None, limit: int = 500) -> list[TaskEvent]:
        if after_id is None:
            cursor = await self.conn.execute(
                "SELECT * FROM task_events WHERE task_id = ? ORDER BY id ASC LIMIT ?",
                (task_id, limit),
            )
        else:
            cursor = await self.conn.execute(
                "SELECT * FROM task_events WHERE task_id = ? AND id > ? ORDER BY id ASC LIMIT ?",
                (task_id, after_id, limit),
            )
        rows = await cursor.fetchall()
        return [self._event_from_row(row) for row in rows]

    async def add_memory(self, kind: str, content: str, metadata: dict[str, Any] | None = None) -> str:
        memory_id = str(uuid.uuid4())
        now = utcnow()
        await self.conn.execute(
            """
            INSERT INTO memory_records (id, kind, content, metadata_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (memory_id, kind, content, json.dumps(metadata or {}), now),
        )
        await self.conn.execute(
            "INSERT INTO memory_fts (id, kind, content) VALUES (?, ?, ?)",
            (memory_id, kind, content),
        )
        await self.conn.commit()
        return memory_id

    async def search_memory(self, query: str, limit: int = 10) -> list[dict[str, Any]]:
        if not query.strip():
            cursor = await self.conn.execute(
                "SELECT * FROM memory_records ORDER BY created_at DESC LIMIT ?",
                (limit,),
            )
            rows = await cursor.fetchall()
            return [self._memory_from_row(row, score=None) for row in rows]

        fts_query = _fts_query(query)
        if fts_query:
            try:
                cursor = await self.conn.execute(
                    """
                    SELECT m.*, bm25(memory_fts) AS score
                    FROM memory_fts
                    JOIN memory_records m ON m.id = memory_fts.id
                    WHERE memory_fts MATCH ?
                    ORDER BY score
                    LIMIT ?
                    """,
                    (fts_query, limit),
                )
                rows = await cursor.fetchall()
                if rows:
                    return [self._memory_from_row(row, score=row["score"]) for row in rows]
            except aiosqlite.OperationalError:
                pass

        like = f"%{query.strip()}%"
        cursor = await self.conn.execute(
            """
            SELECT *, NULL AS score
            FROM memory_records
            WHERE content LIKE ? OR kind LIKE ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (like, like, limit),
        )
        rows = await cursor.fetchall()
        return [self._memory_from_row(row, score=None) for row in rows]

    async def delete_memory(self, memory_id: str) -> None:
        await self.conn.execute("DELETE FROM memory_records WHERE id = ?", (memory_id,))
        await self.conn.execute("DELETE FROM memory_fts WHERE id = ?", (memory_id,))
        await self.conn.commit()

    async def save_credential(
        self,
        *,
        name: str,
        domain: str,
        username: str | None,
        encrypted_payload: str,
    ) -> str:
        credential_id = str(uuid.uuid4())
        now = utcnow()
        await self.conn.execute(
            """
            INSERT INTO credentials
                (id, name, domain, username, encrypted_payload, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (credential_id, name, domain, username, encrypted_payload, now, now),
        )
        await self.conn.commit()
        return credential_id

    async def list_credentials(self) -> list[dict[str, Any]]:
        cursor = await self.conn.execute(
            "SELECT id, name, domain, username, encrypted_payload, created_at FROM credentials ORDER BY created_at DESC"
        )
        return [dict(row) for row in await cursor.fetchall()]

    async def get_credentials_for_domain(self, domain: str) -> list[dict[str, Any]]:
        cursor = await self.conn.execute(
            "SELECT * FROM credentials WHERE ? LIKE '%' || domain || '%' OR domain LIKE '%' || ? || '%'",
            (domain, domain),
        )
        return [dict(row) for row in await cursor.fetchall()]

    async def delete_credential(self, credential_id: str) -> None:
        await self.conn.execute("DELETE FROM credentials WHERE id = ?", (credential_id,))
        await self.conn.commit()

    async def save_screenshot(self, task_id: str, path: str) -> str:
        screenshot_id = str(uuid.uuid4())
        await self.conn.execute(
            "INSERT INTO screenshots (id, task_id, path, created_at) VALUES (?, ?, ?, ?)",
            (screenshot_id, task_id, path, utcnow()),
        )
        await self.conn.commit()
        return screenshot_id

    async def latest_screenshot(self, task_id: str) -> str | None:
        cursor = await self.conn.execute(
            "SELECT path FROM screenshots WHERE task_id = ? ORDER BY created_at DESC LIMIT 1",
            (task_id,),
        )
        row = await cursor.fetchone()
        return row["path"] if row else None

    def _task_from_row(self, row: aiosqlite.Row) -> TaskResponse:
        return TaskResponse(
            id=row["id"],
            instruction=row["instruction"],
            status=TaskStatus(row["status"]),
            provider=row["provider"],
            model=row["model"],
            created_at=datetime.fromisoformat(row["created_at"]),
            updated_at=datetime.fromisoformat(row["updated_at"]),
            result=row["result"],
            error=row["error"],
            metadata=json.loads(row["metadata_json"] or "{}"),
        )

    def _event_from_row(self, row: aiosqlite.Row) -> TaskEvent:
        return TaskEvent(
            id=row["id"],
            task_id=row["task_id"],
            type=row["type"],
            message=row["message"],
            payload=json.loads(row["payload_json"] or "{}"),
            created_at=datetime.fromisoformat(row["created_at"]),
        )

    def _memory_from_row(self, row: aiosqlite.Row, score: float | None) -> dict[str, Any]:
        return {
            "id": row["id"],
            "kind": row["kind"],
            "content": row["content"],
            "metadata": json.loads(row["metadata_json"] or "{}"),
            "score": score,
            "created_at": row["created_at"],
        }
