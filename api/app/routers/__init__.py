"""API route modules.

Import routers here to expose them via the FastAPI application. The
registration occurs in `app.main` where they are mounted with prefixes.
"""

from . import (
    ingest,
    scenes,
    passes,
    patches,
    reports,
    voices,
    characters,
    search,
    batch,
    export,
    settings,
    commits,
    creative,
    configs,
)  # noqa: F401

__all__ = [
    "ingest",
    "scenes",
    "passes",
    "patches",
    "reports",
    "voices",
    "characters",
    "search",
    "batch",
    "export",
    "settings",
    "commits",
    "creative",
    "configs",
]