from __future__ import annotations

from enum import StrEnum
from typing import Any

from pydantic import BaseModel, Field


class BrowserActionType(StrEnum):
    navigate = "navigate"
    click = "click"
    input = "input"
    scroll = "scroll"
    upload_file = "upload_file"
    download_file = "download_file"
    switch_tab = "switch_tab"
    close_tab = "close_tab"
    screenshot = "screenshot"
    extract = "extract"
    evaluate = "evaluate"


class BrowserAction(BaseModel):
    type: BrowserActionType
    target: str | None = None
    value: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
