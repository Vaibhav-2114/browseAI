# Architecture

```mermaid
flowchart LR
  UI[React Dashboard] --> API[FastAPI API]
  API --> TM[Task Manager]
  TM --> Planner[Planner Agent]
  TM --> Executor[Task Execution Agent]
  Executor --> BU[browser-use Agent]
  BU --> Chrome[Chrome / Chromium]
  Executor --> Memory[Memory Agent]
  Memory --> SQLite[(SQLite)]
  Memory --> Chroma[(ChromaDB)]
  Executor --> Vault[Encrypted Vault]
  TM --> Events[Event Bus]
  Events --> UI
  TM -. optional .-> Redis[(Redis Queue)]
```

## Runtime Loop

1. The API accepts a natural language task and stores it in SQLite.
2. Planner Agent creates an execution plan using task text and recalled memory.
3. Task Execution Agent builds a browser-use prompt, browser session, tools, LLM, and safety context.
4. browser-use observes the page, decides actions, controls Chrome through Playwright, and validates progress.
5. Events stream to the dashboard over Server-Sent Events and WebSocket.
6. Successful workflows, selectors, task outcomes, and preferences are stored in memory.
7. Recovery Agent classifies failures and emits retry strategy.

## Module Map

- `backend/`: FastAPI app, persistence, task runtime, optional Redis queue.
- `api/`: HTTP, SSE, WebSocket, uploads, screenshots, memory, vault, sessions.
- `agents/`: planner, executor, LLM factory, memory agent, recovery, vision, custom tools.
- `browser/`: browser-use session factory, Playwright helper, humanized interaction utilities.
- `memory/`: SQLite memory, optional ChromaDB vector store, encrypted credential vault.
- `frontend/`: React dashboard with live logs, browser preview, task history, memory search.
- `plugins/`: manifest-based plugin loader.

