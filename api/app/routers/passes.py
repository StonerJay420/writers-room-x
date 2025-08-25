"""Pass orchestration endpoints.

This module contains routes that trigger agent passes on scenes. Currently
these endpoints are stubs to be implemented in subsequent prompts.
"""

from fastapi import APIRouter, Depends

from ..deps import get_settings_dep, get_db

router = APIRouter()


@router.post("/run")
async def run_pass_route(payload: dict, db=Depends(get_db)) -> dict:
    """Run a pass of agents on a scene.

    Request body:
    ```json
    { "scene_id": "ch02_s03", "agents": ["lore_archivist","grim_editor","tone_metrics"], "edge_intensity": 1 }
    ```
    Returns the supervisor result.
    """
    from ..services.pass_service import run_pass

    scene_id = payload.get("scene_id")
    agents = payload.get("agents", [])
    edge_intensity = int(payload.get("edge_intensity", 0))
    edge_overrides = payload.get("edge_overrides")
    result = await run_pass(scene_id, agents, edge_intensity, db, edge_overrides=edge_overrides)
    return {"scene_id": scene_id, **result}


@router.get("/debate/{scene_id}")
def get_debate_transcript(scene_id: str) -> dict:
    """Return the debate transcript for a scene.

    Reads the saved JSON file from artifacts/debate/{scene_id}.json. If no
    transcript exists, returns an empty list.
    """
    from pathlib import Path
    import json
    path = Path("artifacts/debate") / f"{scene_id}.json"
    if not path.exists():
        return {"messages": []}
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"messages": []}