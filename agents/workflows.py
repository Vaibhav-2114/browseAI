from __future__ import annotations

WORKFLOW_TEMPLATES: dict[str, str] = {
    "google_search": "Open DuckDuckGo or Google, search for the topic, inspect reliable results, and summarize.",
    "linkedin_jobs": "Open LinkedIn, verify login state, search jobs, filter by query/location, and extract roles.",
    "amazon_search": "Open Amazon, search products, apply budget filters, compare ratings, and summarize options.",
    "gmail_unread": "Open Gmail, verify login, search unread messages matching the sender/query, and summarize.",
    "pdf_download": "Navigate to the requested source, locate the PDF link, download it, and report the local path.",
    "multi_tab_research": "Open relevant results in separate tabs, compare sources, extract evidence, and summarize.",
}

