"""Export endpoints.

Provide various export operations for diffs, project state, reports and
chapter markdown. These endpoints allow users to download multiple diffs
at once, serialize the entire project for offline backup, and obtain
concatenated chapter documents. Implementations are intentionally simple
and may not be efficient for large projects.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse, Response
from typing import List, Dict, Any
import io
import zipfile
import json
from pathlib import Path

from ..deps import get_db
from ..models import Scene, Character
from ..utils.config_loader import load_project_cfg

router = APIRouter()


@router.post("/export/diffs")
def export_diffs(payload: dict) -> StreamingResponse:
    """Return a ZIP of diff files for the specified scenes.

    The request body should include ``scene_ids``; for each scene, this
    implementation looks for all diff files in ``artifacts/patches`` whose
    filenames start with the scene ID. Missing files are silently skipped.
    The returned file has content type ``application/zip`` and a filename
    of ``diffs.zip``.
    """
    scene_ids: List[str] = payload.get("scene_ids") or []
    if not scene_ids:
        raise HTTPException(status_code=400, detail="scene_ids required")
    mem = io.BytesIO()
    with zipfile.ZipFile(mem, "w", zipfile.ZIP_DEFLATED) as zf:
        patches_dir = Path("artifacts/patches")
        for scene_id in scene_ids:
            for file in patches_dir.glob(f"{scene_id}_*.diff"):
                try:
                    zf.write(file, arcname=file.name)
                except Exception:
                    pass
    mem.seek(0)
    return StreamingResponse(mem, media_type="application/zip", headers={"Content-Disposition": "attachment; filename=diffs.zip"})


@router.get("/export/project.json")
def export_project(db=Depends(get_db)) -> Response:
    """Export the entire project state as JSON.

    The JSON includes scenes (with metadata and text), characters (with
    metadata) and the project configuration from ``configs/project.yaml``.
    It is returned as an application/json response for easy download.
    """
    # Export scenes
    scenes_data: List[Dict[str, Any]] = []
    for s in db.query(Scene).all():
        try:
            text = Path(s.text_path).read_text(encoding="utf-8")
        except Exception:
            text = ""
        scenes_data.append(
            {
                "id": s.id,
                "chapter": s.chapter,
                "order_in_chapter": s.order_in_chapter,
                "pov": s.pov,
                "location": s.location,
                "text": text,
            }
        )
    # Export characters
    characters_data: List[Dict[str, Any]] = []
    for c in db.query(Character).all():
        characters_data.append({
            "id": c.id,
            "name": c.name,
            "voice_tags": c.voice_tags,
            "preferred_words": c.preferred_words,
            "banned_words": c.banned_words,
        })
    try:
        project_cfg = load_project_cfg()
    except Exception:
        project_cfg = {}
    payload = {
        "scenes": scenes_data,
        "characters": characters_data,
        "project_config": project_cfg,
    }
    return Response(content=json.dumps(payload), media_type="application/json")


@router.get("/export/chapter/{chapter_id}.md")
def export_chapter_markdown(chapter_id: int, db=Depends(get_db)) -> Response:
    """Return a concatenated markdown of all scenes in a chapter.

    Scenes are ordered by ``order_in_chapter``. Each scene is separated
    with a horizontal rule (---) and a heading indicating the scene ID.
    The response is served with ``text/markdown`` MIME type and a file
    name ``chapter_<id>.md`` for download.
    """
    scenes = (
        db.query(Scene)
        .filter(Scene.chapter == chapter_id)
        .order_by(Scene.order_in_chapter)
        .all()
    )
    if not scenes:
        raise HTTPException(status_code=404, detail="Chapter not found")
    parts: List[str] = []
    for s in scenes:
        try:
            text = Path(s.text_path).read_text(encoding="utf-8")
        except Exception:
            text = ""
        parts.append(f"# {s.id}\n\n{text.strip()}\n")
    markdown = "\n---\n".join(parts)
    headers = {
        "Content-Disposition": f"attachment; filename=chapter_{chapter_id}.md"
    }
    return Response(content=markdown, media_type="text/markdown", headers=headers)


@router.get("/export/reports.zip")
def export_reports() -> StreamingResponse:
    """Return a ZIP of all HTML chapter reports in artifacts/reports.

    If the ``artifacts/reports`` directory does not exist or is empty, an
    empty ZIP is returned. The response is served with MIME type
    ``application/zip`` and file name ``reports.zip``.
    """
    mem = io.BytesIO()
    reports_dir = Path("artifacts/reports")
    with zipfile.ZipFile(mem, "w", zipfile.ZIP_DEFLATED) as zf:
        if reports_dir.exists():
            for file in reports_dir.glob("*.html"):
                try:
                    zf.write(file, arcname=file.name)
                except Exception:
                    pass
    mem.seek(0)
    return StreamingResponse(mem, media_type="application/zip", headers={"Content-Disposition": "attachment; filename=reports.zip"})