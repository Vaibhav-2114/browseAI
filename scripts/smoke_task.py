"""Quick API smoke test: create task, poll status, verify per-task Chrome profile."""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

API = "http://127.0.0.1:8000"
ROOT = Path(__file__).resolve().parents[1]
PROFILE_ROOT = ROOT / "data" / "chrome-profiles"
POLL_SECONDS = 180
INTERVAL = 3


def request(method: str, path: str, body: dict | None = None) -> dict:
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        f"{API}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json"} if body else {},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode())


def main() -> int:
    health = request("GET", "/health")
    print("health:", health)

    payload = {
        "instruction": "Open https://example.com and report the main page heading text.",
        "model": {"provider": "ollama", "model": "llama3.1:8b", "use_vision": False},
        "browser": {"headless": True, "record_video": False},
    }
    task = request("POST", "/api/tasks", payload)
    task_id = task["id"]
    print("task_id:", task_id)

    profile_dir = PROFILE_ROOT / task_id
    deadline = time.time() + POLL_SECONDS
    last_status = None
    while time.time() < deadline:
        if profile_dir.exists():
            print("profile_dir_ok:", profile_dir)
        current = request("GET", f"/api/tasks/{task_id}")
        status = current["status"]
        if status != last_status:
            print("status:", status, current.get("error") or "")
            last_status = status
        if status in {"completed", "failed", "stopped"}:
            result_text = (current.get("result") or "")[:500]
            print("result:", result_text.encode("ascii", errors="replace").decode())
            if current.get("error"):
                print("error:", current["error"][:500])
            memories = request("GET", "/api/memory?q=example")
            items = memories if isinstance(memories, list) else memories.get("items", [])
            bad = [
                m
                for m in items
                if isinstance(m, dict)
                and any(
                    s in str(m.get("content", "")).lower()
                    for s in ("gemini-api/docs", "no api key was provided", "agenthistorylist(")
                )
            ]
            if bad:
                print("memory_warning: polluted entries still present:", len(bad))
            else:
                print("memory_ok: no obvious polluted recall in API response")
            return 0 if status == "completed" else 1
        time.sleep(INTERVAL)

    print("timeout waiting for task")
    return 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except urllib.error.URLError as exc:
        print("api_error:", exc, file=sys.stderr)
        raise SystemExit(2) from exc
