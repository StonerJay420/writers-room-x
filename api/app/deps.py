"""Dependency utilities for FastAPI.

This module defines functions that can be used as dependencies in FastAPI
endpoints to provide access to common resources such as the database session
and application settings.
"""

from contextlib import contextmanager
from typing import Iterator

from fastapi import Depends

from .config import Settings, get_settings
from .db import SessionLocal


def get_db() -> Iterator:
    """Provide a database session per request.

    This dependency yields a SQLAlchemy session and ensures it is properly
    closed once the request has been processed.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_settings_dep() -> Settings:
    """Return application settings for injection into endpoints.

    FastAPI will call this function to supply the current settings instance
    wherever it is specified as a dependency.
    """
    return get_settings()