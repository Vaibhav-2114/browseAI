from __future__ import annotations

import uuid
from typing import Any

from config.settings import Settings


class VectorMemoryStore:
    """Chroma-backed vector memory with a graceful no-op fallback."""

    def __init__(self, settings: Settings):
        self.settings = settings
        self._collection: Any | None = None

    def connect(self) -> None:
        if self._collection is not None:
            return
        try:
            import chromadb
        except ImportError:
            self._collection = False
            return
        client = chromadb.PersistentClient(path=str(self.settings.chroma_path))
        self._collection = client.get_or_create_collection(self.settings.vector_collection)

    def add(self, content: str, metadata: dict[str, Any] | None = None) -> str:
        self.connect()
        item_id = str(uuid.uuid4())
        if self._collection:
            self._collection.add(ids=[item_id], documents=[content], metadatas=[metadata or {}])
        return item_id

    def search(self, query: str, limit: int = 5) -> list[dict[str, Any]]:
        self.connect()
        if not self._collection:
            return []
        result = self._collection.query(query_texts=[query], n_results=limit)
        docs = result.get("documents", [[]])[0]
        metas = result.get("metadatas", [[]])[0]
        ids = result.get("ids", [[]])[0]
        distances = result.get("distances", [[]])[0] if result.get("distances") else [None] * len(docs)
        return [
            {"id": ids[i], "content": docs[i], "metadata": metas[i], "score": distances[i]}
            for i in range(len(docs))
        ]

