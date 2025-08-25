"""Top-level package for the Writers' Room X backend.

This module exposes nothing directly but makes the `app` directory importable
when installed as a package or run under uvicorn.
"""

from importlib.metadata import version as _version

__all__ = ["__version__"]
__version__ = _version("writers-room-x") if False else "0.1.0"