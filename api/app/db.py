"""Database utilities.

This module configures the SQLAlchemy engine and session factory used across
the application. At startup, it ensures that the configured data directory
exists. The declarative base `Base` should be used by all ORM models.
"""

from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from .config import settings

# Ensure the data directory exists when using SQLite
db_url = settings.database_url
if db_url.startswith("sqlite"):
    db_path = db_url.split("///", 1)[-1]
    data_dir = Path(db_path).resolve().parent
    data_dir.mkdir(parents=True, exist_ok=True)


# SQLAlchemy engine and session factory
engine = create_engine(db_url, connect_args={"check_same_thread": False} if db_url.startswith("sqlite") else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# Declarative base for models
Base = declarative_base()


def init_db() -> None:
    """Initialize the database by creating all tables.

    This function should be called at application startup to ensure that the
    database schema exists. It inspects all subclasses of `Base` imported in
    `app.models`.
    """
    from . import models  # noqa: F401 – import for side effects

    Base.metadata.create_all(bind=engine)