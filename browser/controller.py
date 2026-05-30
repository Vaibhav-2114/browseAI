from __future__ import annotations

from pathlib import Path

from browser.humanize import human_pause, typing_delay_ms
from browser.observations import InteractiveElement, PageObservation


class PlaywrightBrowserController:
    """Deterministic Playwright helper used by tools and tests."""

    def __init__(self, page):
        self.page = page

    async def observe(self, screenshot_path: str | Path | None = None) -> PageObservation:
        title = await self.page.title()
        url = self.page.url
        text = await self.page.locator("body").inner_text(timeout=3000)
        path = None
        if screenshot_path:
            path = str(screenshot_path)
            await self.page.screenshot(path=path, full_page=True)
        elements = await self._interactive_elements()
        return PageObservation(url=url, title=title, text=text[:20000], screenshot_path=path, elements=elements)

    async def click_text(self, text: str) -> None:
        await human_pause()
        await self.page.get_by_text(text, exact=False).first.click()

    async def type_text(self, selector: str, value: str) -> None:
        locator = self.page.locator(selector).first
        await locator.click()
        await locator.fill("")
        await locator.press_sequentially(value, delay=typing_delay_ms())

    async def _interactive_elements(self) -> list[InteractiveElement]:
        handles = await self.page.locator("a,button,input,select,textarea,[role=button],[tabindex]").all()
        results: list[InteractiveElement] = []
        for index, handle in enumerate(handles[:150]):
            try:
                name = (await handle.inner_text(timeout=250)).strip()
                tag = await handle.evaluate("el => el.tagName.toLowerCase()")
                role = await handle.get_attribute("role") or tag
                results.append(InteractiveElement(index=index, role=role, name=name[:120]))
            except Exception:
                continue
        return results

