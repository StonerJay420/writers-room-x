"""Search API endpoints.

Provides a simple full‑text search across the codex and manuscript scenes. This
implementation does not rely on a vector database; instead it performs a
naïve substring search over local files. It is intended as a placeholder
until semantic search is integrated. Results include a short excerpt and
the path to the source document so that the front‑end can deep link.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List, Dict
from pathlib import Path
import re

from ..deps import get_db
from ..models.scene import Scene


router = APIRouter()


def _find_in_file(path: Path, query: str, max_len: int = 120) -> List[Dict[str, str]]:
    """Return a list of matches in a file.

    Each match contains an excerpt with the query highlighted. The excerpt
    length is capped at ``max_len`` characters. Only the first occurrence
    in each file is returned.
    """
    results: List[Dict[str, str]] = []
    try:
        text = path.read_text(encoding="utf-8")
    except Exception:
        return results
    idx = text.lower().find(query.lower())
    if idx == -1:
        return results
    start = max(idx - max_len // 2, 0)
    end = min(idx + len(query) + max_len // 2, len(text))
    excerpt = text[start:end].strip()
    results.append({"excerpt": excerpt})
    return results


@router.get("/search")
def search_endpoint(
    q: str = Query(..., description="Search term"),
    type: str = Query(
        "all",
        regex="^(codex|manuscript|all)$",
        description="Limit search to codex or manuscript",
    ),
    db=Depends(get_db),
) -> Dict[str, List[Dict[str, str]]]:
    """Search across the codex and manuscript scenes.

    The ``type`` query parameter may be ``codex`` to search only codex files,
    ``manuscript`` to search only scene files, or ``all`` to search both.
    Returns up to 10 results ordered by appearance. Each result includes an
    identifier (scene ID or codex filename), the type (``scene`` or ``codex``),
    an excerpt and the source path.
    """
    term = q.strip()
    if not term:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    results: List[Dict[str, str]] = []
    # Search scenes if requested
    if type in ("manuscript", "all"):
        scenes = db.query(Scene).all()
        for scene in scenes:
            path = Path(scene.text_path)
            hits = _find_in_file(path, term)
            if hits:
                excerpt = hits[0]["excerpt"]
                results.append(
                    {
                        "id": scene.id,
                        "type": "scene",
                        "excerpt": excerpt,
                        "source_path": str(path),
                    }
                )
                if len(results) >= 10:
                    break
    # Search codex if requested and limit not reached
    if type in ("codex", "all") and len(results) < 10:
        codex_dir = Path("codex")
        for file_path in codex_dir.glob("**/*.md"):
            hits = _find_in_file(file_path, term)
            if hits:
                excerpt = hits[0]["excerpt"]
                results.append(
                    {
                        "id": file_path.stem,
                        "type": "codex",
                        "excerpt": excerpt,
                        "source_path": str(file_path),
                    }
                )
                if len(results) >= 10:
                    break
    return {"results": results}
