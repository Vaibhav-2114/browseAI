from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[1]

ENV_VAR_ALIASES = {
    "OPENAI_API_KEY": "VAIBHAV_OPENAI_API_KEY",
    "GOOGLE_API_KEY": "VAIBHAV_GOOGLE_API_KEY",
    "ANTHROPIC_API_KEY": "VAIBHAV_ANTHROPIC_API_KEY",
    "DEEPSEEK_API_KEY": "VAIBHAV_DEEPSEEK_API_KEY",
    "BROWSER_USE_API_KEY": "VAIBHAV_BROWSER_USE_API_KEY",
}


def _is_value_set(value: str | None) -> bool:
    return value is not None and value != ""


def _load_env_file(env_path: Path | str) -> None:
    path = Path(env_path)
    if not path.exists():
        return

    for raw_line in path.read_text().splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if (
            (value.startswith('"') and value.endswith('"'))
            or (value.startswith("'") and value.endswith("'"))
        ):
            value = value[1:-1]

        if key not in os.environ:
            os.environ[key] = value


def _alias_env_keys() -> None:
    for raw_key, prefixed_key in ENV_VAR_ALIASES.items():
        raw_value = os.environ.get(raw_key)
        prefixed_value = os.environ.get(prefixed_key)

        if _is_value_set(prefixed_value) and not _is_value_set(raw_value):
            os.environ[raw_key] = prefixed_value
        if _is_value_set(raw_value) and not _is_value_set(prefixed_value):
            os.environ[prefixed_key] = raw_value


_load_env_file(ROOT_DIR / ".env")
_alias_env_keys()


def _csv(value: Any) -> list[str]:
    if value is None or value == "":
        return []
    if isinstance(value, str):
        return [item.strip() for item in value.split(",") if item.strip()]
    return list(value)


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="VAIBHAV_",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Vaibhav Browser Agent"
    environment: str = "local"
    host: str = "0.0.0.0"
    port: int = 8000
    frontend_origin: str = "http://localhost:5173"
    public_api_base: str = "http://localhost:8000"
    log_level: str = "INFO"

    data_dir: Path = ROOT_DIR / "data"
    sqlite_path: Path = ROOT_DIR / "data" / "vaibhav_agent.db"
    uploads_dir: Path = ROOT_DIR / "data" / "uploads"
    screenshots_dir: Path = ROOT_DIR / "data" / "screenshots"
    conversations_dir: Path = ROOT_DIR / "data" / "conversations"

    redis_url: str = "redis://localhost:6379/0"
    use_redis_queue: bool = False

    llm_provider: str = "ollama"
    llm_model: str = "llama3.1:8b"
    llm_temperature: float = 0.0
    ollama_base_url: str = "http://localhost:11434"
    openai_api_key: str | None = None
    google_api_key: str | None = None
    anthropic_api_key: str | None = None
    deepseek_api_key: str | None = None

    vision_enabled: bool = False
    vision_provider: str = "openai"
    vision_model: str = "gpt-4o"
    vision_detail_level: str = "auto"

    browser_headless: bool = False
    browser_use_system_chrome: bool = False
    browser_channel: str | None = "chrome"
    browser_executable_path: str | None = None
    browser_profile_directory: str = "vaibhav"
    browser_user_data_dir: Path = ROOT_DIR / "data" / "chrome-profiles"
    browser_downloads_dir: Path = ROOT_DIR / "data" / "downloads"
    browser_recordings_dir: Path = ROOT_DIR / "data" / "recordings"
    browser_traces_dir: Path = ROOT_DIR / "data" / "traces"
    browser_window_width: int = 1440
    browser_window_height: int = 1000
    browser_keep_alive: bool = True
    browser_slow_mo_ms: int = 35

    safe_mode: bool = True
    require_confirmation_for_dangerous_actions: bool = True
    allowed_domains: list[str] = Field(default_factory=list)
    blocked_domains: list[str] = Field(default_factory=list)
    max_steps: int = 80
    max_failures: int = 4
    task_timeout_seconds: int = 1800

    vault_key: str | None = None
    vault_key_file: Path = ROOT_DIR / "data" / ".vault.key"

    chroma_path: Path = ROOT_DIR / "data" / "chroma"
    vector_collection: str = "vaibhav_browser_memory"

    @field_validator("allowed_domains", "blocked_domains", mode="before")
    @classmethod
    def parse_domains(cls, value: Any) -> list[str]:
        return _csv(value)

    def ensure_directories(self) -> None:
        os.environ.setdefault("BROWSER_USE_CONFIG_DIR", str(self.data_dir / "browser-use"))
        os.environ.setdefault("XDG_CONFIG_HOME", str(self.data_dir / "xdg-config"))
        os.environ.setdefault("XDG_CACHE_HOME", str(self.data_dir / "xdg-cache"))
        for path in [
            self.data_dir,
            self.uploads_dir,
            self.screenshots_dir,
            self.conversations_dir,
            self.browser_user_data_dir,
            self.browser_downloads_dir,
            self.browser_recordings_dir,
            self.browser_traces_dir,
            self.chroma_path,
            self.data_dir / "browser-use",
            self.data_dir / "xdg-config",
            self.data_dir / "xdg-cache",
        ]:
            path.mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_directories()
    return settings
