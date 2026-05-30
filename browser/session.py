from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from backend.schemas import BrowserOptions
from config.settings import Settings


@dataclass(slots=True)
class BrowserSessionFactory:
    """Creates browser-use Browser instances with persistent profiles."""

    settings: Settings

    def create_browser(self, *, task_id: str, options: BrowserOptions):
        try:
            from browser_use import Browser
        except ImportError as exc:
            raise RuntimeError(
                "browser-use is not installed. Run `pip install -r requirements.txt` "
                "and `python -m playwright install chromium`."
            ) from exc

        headless = self.settings.browser_headless if options.headless is None else options.headless
        session_id = options.session_id or "default"
        profile_root = self.settings.browser_user_data_dir / session_id
        profile_root.mkdir(parents=True, exist_ok=True)

        browser_kwargs = {
            "headless": headless,
            "window_size": {
                "width": self.settings.browser_window_width,
                "height": self.settings.browser_window_height,
            },
            "viewport": {
                "width": self.settings.browser_window_width,
                "height": self.settings.browser_window_height,
            },
            "keep_alive": options.keep_alive,
            "allowed_domains": options.allowed_domains or self.settings.allowed_domains or None,
            "prohibited_domains": options.blocked_domains or self.settings.blocked_domains or None,
            "user_data_dir": str(profile_root),
            "downloads_path": str(self.settings.browser_downloads_dir),
            "accept_downloads": True,
            "auto_download_pdfs": True,
            "record_video_dir": str(self.settings.browser_recordings_dir / task_id)
            if options.record_video
            else None,
            "traces_dir": str(self.settings.browser_traces_dir / task_id),
            "highlight_elements": True,
            "wait_between_actions": max(self.settings.browser_slow_mo_ms / 1000, 0.05),
            "ignore_default_args": ["--extensions-on-chrome-urls"],
        }
        if self.settings.browser_executable_path:
            browser_kwargs["executable_path"] = self.settings.browser_executable_path
        elif self.settings.browser_channel:
            browser_kwargs["channel"] = self.settings.browser_channel

        profile_directory = options.profile_directory or self.settings.browser_profile_directory or "vaibhav"
        if profile_directory.lower() == "default":
            profile_directory = f"vaibhav-{session_id}"
        elif options.profile_directory is None:
            profile_directory = f"{profile_directory}-{session_id}"

        browser_kwargs["profile_directory"] = profile_directory

        use_system = (
            self.settings.browser_use_system_chrome
            if options.use_system_chrome is None
            else options.use_system_chrome
        )
        if use_system:
            supported = {
                k: v
                for k, v in browser_kwargs.items()
                if k not in {"user_data_dir", "channel", "profile_directory"}
            }
            return Browser.from_system_chrome(
                profile_directory=profile_directory,
                **supported,
            )

        try:
            return Browser(**browser_kwargs)
        except Exception as exc:
            supported = {
                k: v
                for k, v in browser_kwargs.items()
                if k not in {"user_data_dir", "channel", "profile_directory"}
            }
            try:
                return Browser.from_system_chrome(
                    profile_directory=profile_directory,
                    **supported,
                )
            except Exception as fallback_exc:
                raise RuntimeError(
                    "Browser launch failed with the default browser provider and system Chrome fallback. "
                    "Check browser executable settings and ensure Chrome is installed."
                ) from fallback_exc

    def storage_state_path(self, session_id: str) -> Path:
        return self.settings.browser_user_data_dir / session_id / "storage_state.json"
