import pytest

from backend.database import Database
from backend.schemas import TaskCreateRequest
from config.settings import Settings


@pytest.mark.asyncio
async def test_database_task_and_memory_roundtrip(tmp_path):
    settings = Settings(sqlite_path=tmp_path / "agent.db", data_dir=tmp_path)
    database = Database(settings)
    await database.connect()
    try:
        task = await database.create_task(
            TaskCreateRequest(instruction="Read latest AI news"),
            provider="ollama",
            model="llama3.1:8b",
        )
        loaded = await database.get_task(task.id)
        assert loaded is not None
        assert loaded.instruction == "Read latest AI news"

        memory_id = await database.add_memory("workflow", "DuckDuckGo worked well for AI news")
        rows = await database.search_memory("DuckDuckGo")
        assert rows[0]["id"] == memory_id
    finally:
        await database.close()

