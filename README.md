# Vaibhav Browser Agent

Production-oriented local browser AI agent platform built with Python, FastAPI, browser-use, Playwright, React, TailwindCSS, SQLite, Redis, ChromaDB, and Docker.

## What It Does

Vaibhav Browser Agent accepts natural language tasks, launches a real Chrome/Chromium browser, observes pages, plans steps, clicks, types, scrolls, uploads/downloads files, reuses persistent sessions, streams logs to a web dashboard, stores useful memory, and recovers from common browser automation failures.

## Architecture

```mermaid
flowchart TD
  User[User] --> UI[React Dashboard]
  UI --> API[FastAPI Backend]
  API --> Runtime[Task Manager]
  Runtime --> Planner[Planner Agent]
  Runtime --> Executor[Task Execution Agent]
  Executor --> BrowserUse[browser-use]
  BrowserUse --> Playwright[Playwright]
  Playwright --> Chrome[Chrome / Chromium]
  Executor --> Memory[SQLite + ChromaDB]
  Executor --> Vault[Encrypted Credential Vault]
  Runtime --> Stream[SSE / WebSocket Logs]
  Stream --> UI
  Runtime -. queue .-> Redis[(Redis)]
```

## Folder Structure

```text
backend/     FastAPI app, database, task runtime, Redis queue adapter
api/         Routes for tasks, streams, memory, vault, sessions, settings
agents/      Planner, executor, LLM factory, memory, recovery, vision, tools
browser/     browser-use session factory and Playwright helpers
memory/      SQLite memory, Chroma vector memory, encrypted vault
frontend/    React + Tailwind dashboard
plugins/     Manifest-based plugin architecture
docker/      Backend/frontend container files and nginx config
tests/       Unit, API, and workflow tests
docs/        Architecture, API, security, examples
scripts/     Windows and Linux setup/dev helpers
```

## Local Setup

### Windows PowerShell

```powershell
Copy-Item .env.example .env
.\scripts\setup.ps1
.\scripts\dev.ps1
```

### Linux/macOS

```bash
cp .env.example .env
chmod +x scripts/setup.sh scripts/dev.sh
./scripts/setup.sh
./scripts/dev.sh
```

Dashboard: `http://localhost:5173`  
Backend: `http://localhost:8000`  
API docs: `http://localhost:8000/docs`

## Ollama

```bash
ollama serve
ollama pull llama3.1:8b
```

Use the dashboard model selector or set:

```env
VAIBHAV_LLM_PROVIDER=ollama
VAIBHAV_LLM_MODEL=llama3.1:8b
```

## Cloud Models

Set any provider key in `.env`:

```env
OPENAI_API_KEY=
GOOGLE_API_KEY=
ANTHROPIC_API_KEY=
DEEPSEEK_API_KEY=
BROWSER_USE_API_KEY=
```

Supported dashboard providers include OpenAI, Gemini, Anthropic, Ollama, DeepSeek, and Browser Use Cloud.

## Docker

```bash
cp .env.example .env
docker compose up --build
```

With Ollama service:

```bash
docker compose --profile ollama up --build
```

GPU acceleration for Ollama is enabled in `docker-compose.yml` through the NVIDIA device reservation block. Install the NVIDIA Container Toolkit on Linux hosts before using it.

## Example Tasks

```text
Read latest AI news and summarize the top five developments.
Open Amazon and find gaming laptops under 70k. Do not buy anything.
Login to LinkedIn and search for AI internships in India.
Login to Gmail and search unread emails from Amazon.
Download the latest PDF report from this website.
Fill this form automatically, then stop before submitting.
```

## Browser Sessions

By default, browser profiles live in `data/chrome-profiles/{session_id}`. This keeps cookies, localStorage, downloads, recordings, and traces local. To use your real Chrome profile:

```env
VAIBHAV_BROWSER_USE_SYSTEM_CHROME=true
VAIBHAV_BROWSER_PROFILE_DIRECTORY=Default
```

Close existing Chrome windows before launching a real profile to avoid profile locks.

## Security

- Credentials are encrypted with Fernet.
- The vault never returns plaintext secrets through the API.
- Safe mode asks before payment, purchase, booking, account deletion, or final submission.
- Domain allow/block lists can restrict navigation.
- CAPTCHA solving remains human-in-the-loop in the visible browser.

## Development Commands

```bash
python -m uvicorn backend.main:app --reload
cd frontend && npm run dev
pytest
ruff check .
```

## Documentation

- `docs/architecture.md`
- `docs/api.md`
- `docs/security.md`
- `docs/examples.md`

