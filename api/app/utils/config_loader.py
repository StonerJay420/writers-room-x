"""YAML configuration loader and validator.

This module defines functions to load and validate configuration files from
the `configs/` directory. It uses Pydantic models to ensure the shapes of
the YAML contents match expectations and caches results for reuse.
"""

import os
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

import yaml  # type: ignore
from fastapi import HTTPException
from pydantic import BaseModel, Field, validator


CONFIG_DIR = Path(__file__).resolve().parents[3] / "configs"


class AgentConfig(BaseModel):
    model: str
    temperature: float
    max_tokens: Optional[int] = None
    tools: Optional[List[str]] = None


class AgentsConfig(BaseModel):
    __root__: Dict[str, AgentConfig]


class MetricBand(BaseModel):
    min: float = Field(default=0.0)
    max: float = Field(default=100.0)


class MetricsConfig(BaseModel):
    __root__: Dict[str, MetricBand]


class ProjectConfig(BaseModel):
    edge_intensity: int
    patch_variants: List[str]
    chapter_reversal_percent: List[int]
    banned_global: List[str]


# Persona configuration models and loader
class PersonaSpec(BaseModel):
    label: str
    temp: float = Field(default=0.7)


class PersonasConfig(BaseModel):
    personas: Dict[str, PersonaSpec]


def is_digitalocean_environment():
    """Check if running in DigitalOcean environment."""
    # DigitalOcean App Platform sets this environment variable
    return os.getenv("DIGITALOCEAN_APP_NAME") is not None



def _load_yaml(path: Path) -> Any:
    if not path.exists():
        raise FileNotFoundError(f"Config file not found: {path}")
    with path.open("r", encoding="utf-8") as f:
        return yaml.safe_load(f)


@lru_cache()
def load_agents_cfg() -> Dict:
    """Load and validate agents configuration."""
    try:
        # Use DigitalOcean-specific config if in DigitalOcean environment
        if is_digitalocean_environment():
            config_file = "agents_digitalocean.yaml"
        else:
            config_file = "agents.yaml"
            
        data = _load_yaml(CONFIG_DIR / config_file)
        cfg = AgentsConfig.parse_obj(data)
        return cfg.__root__
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Invalid agents config: {exc}")


@lru_cache()
def load_metrics_cfg() -> Dict:
    """Load and validate metrics configuration."""
    try:
        data = _load_yaml(CONFIG_DIR / "metrics.yaml")
        cfg = MetricsConfig.parse_obj(data)
        return {k: {"min": v.min, "max": v.max} for k, v in cfg.__root__.items()}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Invalid metrics.yaml: {exc}")


@lru_cache()
def load_project_cfg() -> Dict:
    """Load and validate project configuration."""
    try:
        data = _load_yaml(CONFIG_DIR / "project.yaml")
        cfg = ProjectConfig.parse_obj(data)
        return cfg.dict()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Invalid project.yaml: {exc}")


@lru_cache()
def load_personas_cfg() -> Dict[str, Dict]:
    """Load personas configuration from personas.yaml.

    Returns a mapping of persona key to its properties. If the file is
    missing, returns an empty dict. Any validation errors raise a
    HTTPException.
    """
    path = CONFIG_DIR / "personas.yaml"
    if not path.exists():
        return {}
    try:
        data = _load_yaml(path)
        cfg = PersonasConfig.parse_obj(data)
        # Convert Pydantic models to plain dicts
        return {k: v.dict() for k, v in cfg.personas.items()}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Invalid personas.yaml: {exc}")