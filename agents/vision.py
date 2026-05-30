from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(slots=True)
class VisionAnalysis:
    text: str
    notes: str


class VisionAgent:
    """Optional OCR layer. Multimodal LLM vision is delegated to browser-use."""

    async def analyze_screenshot(self, path: str | Path) -> VisionAnalysis:
        screenshot = Path(path)
        if not screenshot.exists():
            return VisionAnalysis(text="", notes="Screenshot not found.")
        try:
            import pytesseract
            from PIL import Image
        except ImportError:
            return VisionAnalysis(text="", notes="Install pillow and pytesseract for local OCR.")
        text = pytesseract.image_to_string(Image.open(screenshot))
        return VisionAnalysis(text=text.strip(), notes="OCR completed.")

