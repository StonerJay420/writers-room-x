"""Voice simulation endpoints.

Expose routes to generate dialogue line variants and record the user's
selected choice. These endpoints support the voice simulator agent.
"""

from fastapi import APIRouter, Depends, HTTPException

from sqlalchemy.orm import Session

from ..deps import get_db
from ..models import Scene, VoiceChoice
from ..agents.voice_simulator import simulate_voice


router = APIRouter()


@router.post("/simulate")
async def simulate_voice_endpoint(payload: dict, db: Session = Depends(get_db)) -> dict:
    """Simulate character voice for the given scene.

    Request body: `{ "scene_id": "ch01_s01" }`
    Returns: `{ "lines": [ { "line_id": "L23", "original": "...", "variants": { "A": "...", "B": "...", "C": "..." } }, ... ] }`
    """
    scene_id = payload.get("scene_id")
    if not scene_id:
        raise HTTPException(status_code=400, detail="scene_id is required")
    scene = db.query(Scene).filter(Scene.id == scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    with open(scene.text_path, "r", encoding="utf-8") as f:
        text = f.read()
    result = await simulate_voice(text, {}, "stylist-1")
    return result


@router.post("/choose")
async def choose_voice_endpoint(payload: dict, db: Session = Depends(get_db)) -> dict:
    """Record the user's choice of a voice variant.

    Request body: `{ "scene_id": "ch01_s01", "line_id": "L23", "choice": "A" }`
    Returns: `{ "status": "ok" }`
    """
    scene_id = payload.get("scene_id")
    line_id = payload.get("line_id")
    choice = payload.get("choice")
    if not all([scene_id, line_id, choice]):
        raise HTTPException(status_code=400, detail="scene_id, line_id and choice are required")
    # Persist the choice
    voice_choice = VoiceChoice(scene_id=scene_id, line_id=line_id, choice=choice)
    db.add(voice_choice)
    db.commit()
    return {"status": "ok"}