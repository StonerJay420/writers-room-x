"""Scenes API endpoints.

Provides listing and retrieval of scenes. Future prompts will extend this
module to support filtering and searching by chapter or other metadata.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_db
from ..models import Scene, SceneTag

router = APIRouter()


@router.get("")
def list_scenes(
    chapter: Optional[int] = None,
    search: Optional[str] = None,
    tags: Optional[str] = None,
    db=Depends(get_db),
) -> List[dict]:
    """Return a list of scene metadata.

    Filters may be applied by chapter number or a search term (currently
    unimplemented). The response contains only basic metadata and omits
    full text contents for efficiency.
    """
    query = db.query(Scene)
    if chapter is not None:
        query = query.filter(Scene.chapter == chapter)
    # Filter by tags if provided
    if tags:
        tag_list = [t.strip() for t in tags.split(",") if t.strip()]
        if tag_list:
            # Join with SceneTag table for each tag; ensure all tags present
            for tag in tag_list:
                query = query.filter(SceneTag.scene_id == Scene.id).filter(SceneTag.tag == tag)
    # TODO: implement search by ID, POV, location or filename
    scenes = query.all()
    return [
        {
            "id": s.id,
            "chapter": s.chapter,
            "order_in_chapter": s.order_in_chapter,
            "pov": s.pov,
            "location": s.location,
            "text_path": s.text_path,
        }
        for s in scenes
    ]


@router.get("/{scene_id}")
def get_scene(scene_id: str, db=Depends(get_db)) -> dict:
    """Return metadata and text for a specific scene.

    Raises 404 if the scene does not exist.
    """
    scene = db.query(Scene).filter(Scene.id == scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except FileNotFoundError:
        text = ""
    return {
        "meta": {
            "id": scene.id,
            "chapter": scene.chapter,
            "order_in_chapter": scene.order_in_chapter,
            "pov": scene.pov,
            "location": scene.location,
            "text_path": scene.text_path,
        },
        "text": text,
    }


@router.get("/{scene_id}/history")
def scene_history(scene_id: str, db=Depends(get_db)) -> dict:
    """Return commit history for a scene.

    This stub implementation returns a fixed list of commits. In a full
    implementation, the commit log would be read from git for the file
    associated with the scene. Each entry includes the commit SHA,
    message, date, author and a diff URL for retrieving the patch.
    """
    # TODO: integrate with git history
    # For now return a static list with a single entry to satisfy
    # front‑end expectations.
    return {
        "commits": [
            {
                "sha": "0000000",
                "msg": "Initial commit",
                "date": "2023-01-01T00:00:00Z",
                "author": "System",
                "diff_url": f"/patches/commit/0000000.diff",
            }
        ]
    }


@router.get("/{scene_id}/tags")
def get_scene_tags(scene_id: str, db=Depends(get_db)) -> dict:
    """Return the list of tags associated with a scene.

    If the scene does not exist, a 404 error is raised. Tags are returned
    as a simple list of strings. A missing scene returns 404 to keep
    semantics consistent with other endpoints.
    """
    scene = db.query(Scene).filter(Scene.id == scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    tags = db.query(SceneTag.tag).filter(SceneTag.scene_id == scene_id).all()
    return {"tags": [t[0] for t in tags]}


@router.post("/{scene_id}/tags")
def set_scene_tags(scene_id: str, payload: dict, db=Depends(get_db)) -> dict:
    """Replace the tags for a scene.

    The request body should include a ``tags`` list. Existing tags are
    removed and replaced with the provided list. Duplicate tags are
    ignored. Returns the updated list of tags. A missing scene returns
    a 404 error.
    """
    scene = db.query(Scene).filter(Scene.id == scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    tags = payload.get("tags")
    if not isinstance(tags, list):
        raise HTTPException(status_code=400, detail="tags must be a list")
    # Deduplicate and clean strings
    clean_tags = []
    for tag in tags:
        if not isinstance(tag, str):
            continue
        t = tag.strip()
        if t and t not in clean_tags:
            clean_tags.append(t)
    # Remove existing tags
    db.query(SceneTag).filter(SceneTag.scene_id == scene_id).delete()
    # Insert new tags
    for t in clean_tags:
        db.add(SceneTag(scene_id=scene_id, tag=t))
    db.commit()
    return {"tags": clean_tags}