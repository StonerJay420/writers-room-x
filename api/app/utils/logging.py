"""Structured logging utilities.

This module configures the Python logging system to emit JSON lines with
contextual fields such as timestamp, log level, message, route, and
correlation ID. It also defines a helper to redact sensitive values.
"""

import json
import logging
import os
import sys
from datetime import datetime
from typing import Any

from fastapi import Request


def redact(value: str) -> str:
    """Redact secrets from strings (very simple implementation)."""
    if value and len(value) > 8:
        return value[:4] + "..." + value[-4:]
    return value


class JsonRequestFormatter(logging.Formatter):
    """Formatter that outputs logs as JSON lines with request context."""

    def format(self, record: logging.LogRecord) -> str:
        log_entry = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "level": record.levelname,
            "message": record.getMessage(),
        }
        # Include extra fields if present
        for key in ("route", "request_id", "extra"):
            if hasattr(record, key):
                log_entry[key] = getattr(record, key)
        return json.dumps(log_entry)


def setup_logging() -> None:
    """Configure the root logger for structured JSON output."""
    # Check if running in DigitalOcean environment
    is_digitalocean = os.getenv("DIGITALOCEAN_APP_NAME") is not None
    
    # In DigitalOcean, ensure logs go to stdout in JSON format
    if is_digitalocean:
        handler = logging.StreamHandler(sys.stdout)
    else:
        handler = logging.StreamHandler()
        
    handler.setFormatter(JsonRequestFormatter())
    root = logging.getLogger()
    root.setLevel(logging.INFO)
    root.handlers = [handler]
    
    # Add DigitalOcean environment info to logs if applicable
    if is_digitalocean:
        logging.info(
            "Application started in DigitalOcean environment",
            extra={
                "environment": "digitalocean",
                "app_name": os.getenv("DIGITALOCEAN_APP_NAME", "unknown"),
                "region": os.getenv("DIGITALOCEAN_REGION", "unknown")
            }
        )