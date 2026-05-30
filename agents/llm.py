from __future__ import annotations

from typing import Any

from config.settings import Settings


class LLMFactory:
    """Unified provider adapter for browser-use chat models."""

    def __init__(self, settings: Settings):
        self.settings = settings

    def create(self, provider: str | None = None, model: str | None = None, temperature: float | None = None) -> Any:
        provider = (provider or self.settings.llm_provider).lower()
        model = model or self.settings.llm_model
        temp = self.settings.llm_temperature if temperature is None else temperature

        try:
            from browser_use import ChatAnthropic, ChatBrowserUse, ChatGoogle, ChatOllama, ChatOpenAI
        except ImportError as exc:
            raise RuntimeError("browser-use is required for LLM providers. Install requirements.txt.") from exc

        if provider == "browser_use":
            return ChatBrowserUse(model=model)
        if provider == "openai":
            return ChatOpenAI(model=model, temperature=temp, api_key=self.settings.openai_api_key)
        if provider in {"gemini", "google"}:
            return ChatGoogle(model=model, temperature=temp, api_key=self.settings.google_api_key)
        if provider == "anthropic":
            return ChatAnthropic(model=model, temperature=temp, api_key=self.settings.anthropic_api_key)
        if provider == "ollama":
            return ChatOllama(model=model, host=self.settings.ollama_base_url)
        if provider == "deepseek":
            return ChatOpenAI(
                model=model,
                temperature=temp,
                api_key=self.settings.deepseek_api_key,
                base_url="https://api.deepseek.com",
            )
        raise ValueError(f"Unsupported LLM provider: {provider}")
