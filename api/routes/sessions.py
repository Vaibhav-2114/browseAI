from __future__ import annotations

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("")
async def list_sessions(request: Request) -> dict:
    settings = request.app.state.settings
    local_profiles = []
    if settings.browser_user_data_dir.exists():
        local_profiles = [
            {"session_id": path.name, "path": str(path)}
            for path in settings.browser_user_data_dir.iterdir()
            if path.is_dir()
        ]

    chrome_profiles = []
    try:
        from browser_use import Browser

        chrome_profiles = Browser.list_chrome_profiles()
    except Exception:
        chrome_profiles = []

    return {"local_profiles": local_profiles, "system_chrome_profiles": chrome_profiles}

