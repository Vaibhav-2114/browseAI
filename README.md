# BrowseAI

**A local-first AI browser agent for completing web tasks through a live Chrome/Chromium session.**

BrowseAI turns natural-language instructions into browser actions, with a planning agent, live task dashboard, persistent browser profiles, memory, credential vault, and human confirmation controls.

## Features

- Natural-language task planning and execution
- Live Chrome/Chromium automation with Playwright and browser-use
- React dashboard with task progress and streamed events
- Persistent browser profiles, cookies, downloads, recordings, and traces
- SQLite and optional ChromaDB memory
- Encrypted credential vault
- Ollama and cloud LLM provider support
- Safe-mode confirmation for sensitive or irreversible actions
- Domain allow and block lists
- Docker and local development workflows

## Stack

| Area | Technology |
| --- | --- |
| UI | React, Vite, TypeScript, Tailwind CSS |
| API | Python, FastAPI, Pydantic |
| Browser | browser-use, Playwright, Chrome/Chromium |
| Data | SQLite, ChromaDB |
| Queue | Redis (optional) |
| LLMs | Ollama, OpenAI, Gemini, Anthropic, DeepSeek |
| Deployment | Docker, Docker Compose |

## Quick Start

### Prerequisites

- Python 3.12
- Node.js 20 or later
- Chromium (installed by the setup scripts)
- Ollama for local models, or an API key for a supported cloud provider

### Linux and macOS

```bash
cp .env.example .env
chmod +x scripts/setup.sh scripts/dev.sh
./scripts/setup.sh
./scripts/dev.sh
```

### Windows PowerShell

```powershell
Copy-Item .env.example .env
.\scripts\setup.ps1
.\scripts\dev.ps1
```

Open:

- Dashboard: <http://localhost:5173>
- API: <http://localhost:8000>
- API documentation: <http://localhost:8000/docs>

## Configuration

Start with `.env.example`, then configure the model provider and browser behavior in `.env`.

### Ollama

```bash
ollama serve
ollama pull llama3.1:8b
```

```env
VAIBHAV_LLM_PROVIDER=ollama
VAIBHAV_LLM_MODEL=llama3.1:8b
VAIBHAV_OLLAMA_BASE_URL=http://localhost:11434
```

### Cloud Providers

```env
OPENAI_API_KEY=
GOOGLE_API_KEY=
ANTHROPIC_API_KEY=
DEEPSEEK_API_KEY=
BROWSER_USE_API_KEY=
```

The dashboard provider selector supports OpenAI, Gemini, Anthropic, Ollama, DeepSeek, and Browser Use Cloud.

### Browser and Safety

```env
VAIBHAV_BROWSER_HEADLESS=false
VAIBHAV_SAFE_MODE=true
VAIBHAV_ALLOWED_DOMAINS=
VAIBHAV_BLOCKED_DOMAINS=
VAIBHAV_MAX_STEPS=80
VAIBHAV_TASK_TIMEOUT_SECONDS=1800
```

Browser profiles are stored under `data/chrome-profiles/{session_id}` by default. To attach a local Chrome profile, set `VAIBHAV_BROWSER_USE_SYSTEM_CHROME=true` and choose a profile directory, then close existing Chrome windows before starting a task.

```env
VAIBHAV_BROWSER_USE_SYSTEM_CHROME=true
VAIBHAV_BROWSER_PROFILE_DIRECTORY=Default
```

## Docker

```bash
cp .env.example .env
docker compose up --build
```

To include Ollama:

```bash
docker compose --profile ollama up --build
```

GPU acceleration for Ollama requires the NVIDIA Container Toolkit on Linux hosts.

## Example Tasks

```text
Search the latest AI agent benchmarks and summarize the top three findings.
Open Amazon India and find gaming laptops under 70k. Do not buy anything.
Login to LinkedIn and search for AI internships in India.
Search Gmail for unread Amazon emails and summarize order-related messages.
Download the latest annual report PDF from the target company website.
Fill this form using the uploaded resume details, then stop before submitting.
```

## Architecture

```mermaid
flowchart TD
  User[User] --> UI[React Dashboard]
  UI --> API[FastAPI Backend]
  API --> Runtime[Task Manager]
  Runtime --> Planner[Planner Agent]
  Runtime --> Executor[Execution Agent]
  Executor --> Browser[browser-use + Playwright]
  Browser --> Chrome[Chrome / Chromium]
  Executor --> Memory[SQLite + ChromaDB]
  Executor --> Vault[Encrypted Credential Vault]
  Runtime --> Events[Live Events]
  Events --> UI
  Runtime -. optional .-> Redis[(Redis)]
```

## Folder Structure

```text
backend/     FastAPI application, database, task runtime, and event bus
api/         HTTP, streaming, memory, vault, sessions, and settings routes
agents/      Planner, executor, LLM, memory, recovery, vision, and tools
browser/     Browser session, Playwright, security, and recording helpers
memory/      SQLite memory, vector store, and encrypted credential vault
frontend/    React dashboard
plugins/     Manifest-based plugin loader
docker/      Backend and frontend container configuration
tests/       API, database, planner, security, and settings tests
docs/        Architecture, API, security, and example documentation
scripts/     Local setup and development helpers
```

## Development

```bash
python -m uvicorn backend.main:app --reload
cd frontend && npm run dev
pytest
ruff check .
```

## Security

- Credentials are stored with Fernet encryption and key metadata only is exposed through the API.
- If `VAIBHAV_VAULT_KEY` is unset locally, a development key is generated under `data/`.
- Safe mode requires confirmation before purchases, payments, bookings, deletion, transfers, or final submissions.
- Domain allow and block lists restrict navigation.
- CAPTCHAs and two-factor authentication remain human-in-the-loop.

## Documentation

- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Security](docs/security.md)
- [Examples](docs/examples.md)
