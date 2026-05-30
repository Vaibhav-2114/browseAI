from __future__ import annotations

from dataclasses import dataclass
from fnmatch import fnmatch
from urllib.parse import urlparse

DANGEROUS_KEYWORDS = {
    "buy",
    "purchase",
    "checkout",
    "pay",
    "payment",
    "transfer",
    "send money",
    "delete account",
    "place order",
    "book ticket",
    "submit application",
}


@dataclass(slots=True)
class DomainPolicy:
    allowed_domains: list[str]
    blocked_domains: list[str]

    def is_allowed(self, url: str) -> bool:
        host = urlparse(url).hostname or url
        if any(self._matches(host, pattern) for pattern in self.blocked_domains):
            return False
        if not self.allowed_domains:
            return True
        return any(self._matches(host, pattern) for pattern in self.allowed_domains)

    @staticmethod
    def _matches(host: str, pattern: str) -> bool:
        clean = pattern.replace("https://", "").replace("http://", "").strip("/")
        return fnmatch(host, clean) or host == clean


def requires_human_confirmation(instruction: str) -> bool:
    lowered = instruction.lower()
    return any(keyword in lowered for keyword in DANGEROUS_KEYWORDS)

