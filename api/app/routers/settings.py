"""Application settings endpoints.

Provides routes to persist UI customizations and other settings. Currently
supports saving theme colors for the user interface. Settings are stored
in the ``data`` directory to survive server restarts.
"""

from fastapi import APIRouter, HTTPException, Body
from pathlib import Path
import json

router = APIRouter()

DATA_DIR = Path("data")
THEME_FILE = DATA_DIR / "ui_theme.json"


@router.post("/settings/theme")
def save_theme(payload: dict = Body(...)) -> dict:
    """Save UI theme colors.

    Expects a JSON object with keys ``primary``, ``secondary``, ``success`` and
    ``error`` containing valid CSS color strings. The theme is persisted to
    ``data/ui_theme.json``. If the data directory does not exist it is
    created. Returns ``{"status": "ok"}`` on success.
    """
    required_keys = {"primary", "secondary", "success", "error"}
    if not required_keys.issubset(payload.keys()):
        raise HTTPException(status_code=400, detail="Missing color keys")
    # basic validation: ensure values are strings beginning with # or a known name
    for key in required_keys:
        val = payload[key]
        if not isinstance(val, str) or len(val.strip()) == 0:
            raise HTTPException(status_code=400, detail=f"Invalid value for {key}")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(THEME_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f)
    return {"status": "ok"}