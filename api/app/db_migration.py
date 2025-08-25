"""Database migration utilities for PostgreSQL."""

import os
import logging
from sqlalchemy import create_engine, text
from alembic.config import Config
from alembic import command

logger = logging.getLogger(__name__)

def migrate_to_postgres():
    """Run database migrations for PostgreSQL."""
    database_url = os.getenv("DATABASE_URL")
    if not database_url or not database_url.startswith("postgresql"):
        logger.error("DATABASE_URL environment variable not set or not a PostgreSQL URL")
        return False
    
    try:
        # Test connection
        engine = create_engine(database_url)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        
        # Run migrations
        alembic_cfg = Config("alembic.ini")
        alembic_cfg.set_main_option("sqlalchemy.url", database_url)
        command.upgrade(alembic_cfg, "head")
        
        logger.info("Database migration completed successfully")
        return True
    except Exception as e:
        logger.error(f"Database migration failed: {str(e)}")
        return False