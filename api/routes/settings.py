from __future__ import annotations

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("")
async def read_settings(request: Request) -> dict:
    settings = request.app.state.settings
    return {
        "app_name": settings.app_name,
        "environment": settings.environment,
        "safe_mode": settings.safe_mode,
        "default_provider": settings.llm_provider,
        "default_model": settings.llm_model,
        "vision_enabled": settings.vision_enabled,
        "headless": settings.browser_headless,
        "allowed_domains": settings.allowed_domains,
        "blocked_domains": settings.blocked_domains,
    }


@router.get("/models")
async def list_models() -> dict:
    return {
        "providers": [
            {
                "id": "ollama",
                "label": "Ollama",
                "models": ["llama3.1:8b", "qwen2.5:7b", "deepseek-r1:8b", "gemma3:4b"],
            },
            {"id": "openai", "label": "OpenAI", "models": ["gpt-5", "gpt-4o", "gpt-4.1-mini"]},
            {"id": "gemini", "label": "Gemini", "models": ["gemini-2.5-flash", "gemini-2.5-pro"]},
            {"id": "anthropic", "label": "Anthropic", "models": ["claude-sonnet-4-6", "claude-opus-4-1"]},
            {"id": "browser_use", "label": "Browser Use", "models": ["bu-latest"]},
            {"id": "deepseek", "label": "DeepSeek", "models": ["deepseek-chat", "deepseek-reasoner"]},
        ]
    }

