#!/usr/bin/env bash
set -euo pipefail

trap 'kill 0' EXIT
./.venv/bin/python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000 &
(cd frontend && npm run dev) &
wait

