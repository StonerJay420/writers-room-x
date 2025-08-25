"""Commits API endpoints.

Provide access to recent commits across the project. This stub implementation
returns synthetic commit entries derived from scene metadata since no real
git log is available in the challenge environment.
"""

from fastapi import APIRouter, Depends
from typing import List, Dict

from ..deps import get_db
from ..models import Scene

router = APIRouter()


@router.get("/commits/recent")
def recent_commits(count: int = 5, db=Depends(get_db)) -> Dict[str, List[Dict]]:
    """Return recent commit entries across scenes.

    The ``count`` parameter limits the number of entries returned. Since a
    real git history is not available, this endpoint synthesizes commit
    records using scene metadata. Commits are sorted by scene creation
    time descending (approximation). Each entry includes a SHA placeholder,
    message, date and author.
    """
    scenes = (
        db.query(Scene)
        .order_by(Scene.created_at.desc())
        .limit(count)
        .all()
    )
    commits: List[Dict] = []
    for s in scenes:
        commits.append(
            {
                "scene_id": s.id,
                "sha": "0000000",
                "msg": "Initial commit",
                "date": s.created_at.isoformat() if s.created_at else "",
                "author": "System",
            }
        )
    return {"commits": commits}