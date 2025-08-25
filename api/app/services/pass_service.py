"""Pass orchestration service.

This module coordinates running selected agents on a scene and saving their
results. It currently delegates to the supervisor stub and returns its
output directly.
"""

from typing import Dict, List

from sqlalchemy.orm import Session

from ..agents.supervisor import run_supervisor
from ..models import Scene
from ..utils.config_loader import load_metrics_cfg


async def run_pass(
    scene_id: str,
    agents: List[str],
    edge_intensity: int,
    db: Session,
    edge_overrides: Dict | None = None,
) -> Dict:
    """Run a pass of agents on the specified scene.

    :param scene_id: identifier of the scene to process
    :param agents: list of agent names to run
    :param edge_intensity: base red-team edge dial
    :param db: database session
    :param edge_overrides: optional overrides for global, character, or scene
    :return: supervisor result including effective edge intensity
    """
    scene = db.query(Scene).filter(Scene.id == scene_id).first()
    if not scene:
        raise ValueError(f"Scene {scene_id} not found")
    with open(scene.text_path, "r", encoding="utf-8") as f:
        text = f.read()
    # Load metrics configuration from YAML
    try:
        metrics_cfg = load_metrics_cfg()
    except Exception:
        metrics_cfg = {}
    # Determine effective edge intensity using overrides
    effective_edge = edge_intensity
    if edge_overrides:
        try:
            # Scene-specific override
            scene_overrides = edge_overrides.get("scene_overrides", {})
            if scene_overrides and scene_id in scene_overrides:
                effective_edge = int(scene_overrides[scene_id])
            else:
                # Character-specific override (requires POV or character id)
                char_overrides = edge_overrides.get("char_overrides", {})
                pov = getattr(scene, "pov", None)
                if pov and char_overrides and pov in char_overrides:
                    effective_edge = int(char_overrides[pov])
                else:
                    # Global override
                    global_val = edge_overrides.get("global")
                    if global_val is not None:
                        effective_edge = int(global_val)
        except Exception:
            pass
    import logging
    logger = logging.getLogger("api.pass")
    logger.info("Pass started", extra={"route": "/passes/run", "scene_id": scene_id})
    result = await run_supervisor(text, scene.__dict__, metrics_cfg, effective_edge, agents)
    logger.info("Pass finished", extra={"route": "/passes/run", "scene_id": scene_id})
    result["effective_edge"] = effective_edge
    return result