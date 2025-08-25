"""Configuration endpoints.

Provide read-only access to various configuration files used by the API.
Currently exposes the list of co-author personas to the frontend. These
endpoints simply read from YAML configuration files and return JSON
representations. They are intended for UI consumption and not for
modification.
"""

from fastapi import APIRouter, HTTPException

from ..utils.config_loader import load_personas_cfg

router = APIRouter()


@router.get("/configs/personas")
def get_personas() -> dict:
    """Return the configured co-author personas.

    Loads the personas from ``configs/personas.yaml`` using the shared
    configuration loader. Raises a 500 error if the file is invalid.
    """
    try:
        personas = load_personas_cfg()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    return personas
