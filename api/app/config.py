"""Application configuration.

This module defines a Pydantic `Settings` class that reads environment variables
from a `.env` file (if present) and exposes the resulting configuration via
a global `settings` instance. Use `get_settings()` from `deps.py` within
your FastAPI dependency injection functions to access configuration values.
"""

"""Application configuration without relying on Pydantic.

This module defines a lightweight `Settings` class that reads environment
variables (optionally from a `.env` file) and exposes the resulting
configuration via a global `settings` instance. We avoid using Pydantic's
`BaseSettings` to remain compatible with environments where
`pydantic_settings` is not available. To add new configuration values,
extend the `Settings` class accordingly.
"""

from functools import lru_cache
from pathlib import Path
import os

# Try to import python-dotenv to load environment variables from a `.env` file.
# If the package is not available (e.g. in production deployments), silently
# fall back to using whatever environment is already set.
try:
    from dotenv import load_dotenv  # type: ignore
except ImportError:  # pragma: no cover - optional dependency
    def load_dotenv(*args, **kwargs) -> None:  # type: ignore
        return None

# Load environment variables from a `.env` file if present
env_path = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=env_path, override=False)


class Settings:
    """Application settings loaded from environment variables.

    This simple settings class reads values directly from the OS
    environment. If a value is not set, it falls back to a reasonable
    default. New fields can be added here without depending on Pydantic.
    """

    def __init__(self) -> None:
        # API keys and secrets
        self.openrouter_api_key: str | None = os.getenv("OPENROUTER_API_KEY")

        # Database connection string
        self.database_url: str = os.getenv("DATABASE_URL", "sqlite:///data/app.db")

        # External services configuration
        self.chroma_host: str = os.getenv("CHROMA_HOST", "chroma")
        self.chroma_port: int = int(os.getenv("CHROMA_PORT", "8000"))

        # Application ports
        self.api_port: int = int(os.getenv("API_PORT", "8080"))
        self.ui_port: int = int(os.getenv("UI_PORT", "3000"))

        # Git user settings
        self.git_user_name: str = os.getenv("GIT_USER_NAME", "Dev")
        self.git_user_email: str = os.getenv("GIT_USER_EMAIL", "dev@example.com")

        # DigitalOcean specific settings
        self.is_digitalocean: bool = os.getenv("DIGITALOCEAN_APP_NAME") is not None
        
        # If running in DigitalOcean and using PostgreSQL, ensure we have the right database URL
        if self.is_digitalocean and os.getenv("DATABASE_URL") and "postgresql" in os.getenv("DATABASE_URL", ""):
            self.database_url = os.getenv("DATABASE_URL")

        # Derived flags
        self.llm_disabled: bool = not bool(self.openrouter_api_key)

    def __repr__(self) -> str:  # pragma: no cover - repr not needed for tests
        return (
            f"Settings(database_url={self.database_url!r}, chroma_host={self.chroma_host!r}, "
            f"chroma_port={self.chroma_port}, api_port={self.api_port}, ui_port={self.ui_port}, "
            f"git_user_name={self.git_user_name!r}, git_user_email={self.git_user_email!r}, "
            f"llm_disabled={self.llm_disabled})"
        )


@lru_cache()
def get_settings() -> Settings:
    """Return a cached Settings instance.

    FastAPI dependencies may call this function to obtain the current
    configuration. The caching ensures that environment variables are only
    parsed once per process.
    """

    return Settings()


# Expose a module-level singleton for convenience
settings = get_settings()