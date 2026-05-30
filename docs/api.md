# API

Base URL: `http://localhost:8000`

## Tasks

- `POST /api/tasks`
- `GET /api/tasks`
- `GET /api/tasks/{task_id}`
- `POST /api/tasks/{task_id}/pause`
- `POST /api/tasks/{task_id}/resume`
- `POST /api/tasks/{task_id}/stop`
- `GET /api/tasks/{task_id}/events`
- `GET /api/tasks/{task_id}/ws`
- `POST /api/tasks/{task_id}/files`
- `GET /api/tasks/{task_id}/screenshots/latest`

Example:

```bash
curl -X POST http://localhost:8000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "instruction": "Open DuckDuckGo and search for latest AI news",
    "model": {"provider": "ollama", "model": "llama3.1:8b", "use_vision": "auto"},
    "browser": {"headless": false, "session_id": "default", "record_video": true}
  }'
```

## Memory

- `GET /api/memory?q=linkedin`
- `POST /api/memory`
- `DELETE /api/memory/{memory_id}`

## Vault

- `POST /api/vault/credentials`
- `GET /api/vault/credentials`
- `DELETE /api/vault/credentials/{credential_id}`

Vault responses never return passwords or TOTP secrets.

## Sessions

- `GET /api/sessions`

Returns local persistent profiles and detected system Chrome profiles when browser-use can inspect them.

