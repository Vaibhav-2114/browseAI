from __future__ import annotations

from dataclasses import dataclass


@dataclass(slots=True)
class RecoveryAdvice:
    should_retry: bool
    strategy: str


class RecoveryAgent:
    def advise(self, error: str, attempts: int) -> RecoveryAdvice:
        lowered = error.lower()
        if attempts >= 3:
            return RecoveryAdvice(False, "Stop repeating this action and choose a new route.")
        if "timeout" in lowered:
            return RecoveryAdvice(True, "Wait for network idle, refresh once, then try keyboard navigation.")
        if "selector" in lowered or "element" in lowered:
            return RecoveryAdvice(
                True,
                "Use role/name, text search, accessibility index, or screenshot-guided clicking.",
            )
        if "captcha" in lowered:
            return RecoveryAdvice(False, "Ask the user to solve CAPTCHA in the visible browser.")
        if "login" in lowered or "auth" in lowered:
            return RecoveryAdvice(True, "Check persistent session, then request scoped credentials or human help.")
        return RecoveryAdvice(True, "Retry with a different browser action and validate page state.")
