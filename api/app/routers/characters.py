"""Character settings endpoints.

This router provides minimal CRUD endpoints for characters.  It
exposes read and update operations needed by the character settings
page.  Character voice tags, preferred words and banned words are
serialized as JSON lists in the database and parsed on the fly.  Edge
intensity overrides are stored in the EdgeOverride table.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
import json

from ..deps import get_db
from ..models import Character, EdgeOverride

router = APIRouter()


@router.get("")
def list_characters(db: Session = Depends(get_db)) -> list[dict]:
    """Return a list of characters (id and name).

    Provides minimal metadata needed for dashboards and selection menus.
    """
    chars = db.query(Character).all()
    return [{"id": c.id, "name": c.name} for c in chars]


@router.get("/{character_id}")
def get_character(character_id: str, db: Session = Depends(get_db)) -> dict:
    """Return character settings and edge override.

    Response example:
    ```json
    {
      "id": "char01",
      "name": "Alice",
      "tags": ["hero", "pilot"],
      "preferred": ["brave"],
      "banned": ["coward"],
      "edge_intensity": 1,
      "updated_at": "2023-01-01T00:00:00Z"
    }
    ```
    """
    char = db.query(Character).filter(Character.id == character_id).first()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")
    def parse_json(field: str | None) -> list[str]:
        if not field:
            return []
        try:
            return json.loads(field)
        except Exception:
            return []
    # Fetch edge override if present
    override = (
        db.query(EdgeOverride)
        .filter(EdgeOverride.scope == "character", EdgeOverride.ref_id == character_id)
        .first()
    )
    edge_value = override.value if override else 0
    return {
        "id": char.id,
        "name": char.name,
        "tags": parse_json(char.voice_tags_json),
        "preferred": parse_json(char.preferred_words_json),
        "banned": parse_json(char.banned_words_json),
        "edge_intensity": edge_value,
        "updated_at": char.updated_at.isoformat() if char.updated_at else None,
    }


@router.post("/{character_id}")
def update_character(character_id: str, payload: dict, db: Session = Depends(get_db)) -> dict:
    """Update character settings and edge override.

    Accepts a payload containing `tags`, `preferred`, `banned` and
    `edge_intensity`.  Lists are deduplicated and stored as JSON.
    Edge override is upserted for the character.
    """
    char = db.query(Character).filter(Character.id == character_id).first()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")
    tags = payload.get("tags", [])
    preferred = payload.get("preferred", [])
    banned = payload.get("banned", [])
    edge_intensity = int(payload.get("edge_intensity", 0))
    # Prevent overlap between preferred and banned lists
    if set(preferred) & set(banned):
        raise HTTPException(status_code=400, detail="Preferred and banned lists must not overlap")
    # Deduplicate lists
    tags_list = list(dict.fromkeys(tags))  # preserve order
    preferred_list = list(dict.fromkeys(preferred))
    banned_list = list(dict.fromkeys(banned))
    char.voice_tags_json = json.dumps(tags_list)
    char.preferred_words_json = json.dumps(preferred_list)
    char.banned_words_json = json.dumps(banned_list)
    char.updated_at = datetime.utcnow()
    # Upsert edge override
    override = (
        db.query(EdgeOverride)
        .filter(EdgeOverride.scope == "character", EdgeOverride.ref_id == character_id)
        .first()
    )
    if override:
        override.value = edge_intensity
    else:
        override = EdgeOverride(scope="character", ref_id=character_id, value=edge_intensity)
        db.add(override)
    db.commit()
    return {
        "id": char.id,
        "updated_at": char.updated_at.isoformat(),
        "edge_intensity": edge_intensity,
    }