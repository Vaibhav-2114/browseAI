from __future__ import annotations

import asyncio
import random


async def human_pause(min_ms: int = 80, max_ms: int = 350) -> None:
    await asyncio.sleep(random.uniform(min_ms / 1000, max_ms / 1000))


def typing_delay_ms(base: int = 35, jitter: int = 45) -> int:
    return max(5, base + random.randint(-jitter, jitter))


def scroll_distance(min_px: int = 280, max_px: int = 720) -> int:
    return random.randint(min_px, max_px)

