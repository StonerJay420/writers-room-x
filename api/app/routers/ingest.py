"""Ingestion endpoints.

This module defines API routes under the `/ingest` prefix. At this stage the
implementation is a stub that can be expanded in future prompts to index
documents into the database and Chroma.
"""

from fastapi import APIRouter, Depends

from ..deps import get_settings_dep, get_db


router = APIRouter()


@router.post("/index")
async def index_documents(payload: dict, settings=Depends(get_settings_dep), db=Depends(get_db)) -> dict:
    """Index markdown files into the database and Chroma.

    The request body must contain a JSON object with a list of directory
    paths under the key `paths`. Set `reindex` to `true` to force
    re-ingestion of existing scenes. Returns the number of documents and
    scenes indexed.
    """
    from ..services.ingest_service import ingest_paths

    paths = payload.get("paths", [])
    reindex = bool(payload.get("reindex", False))
    result = await ingest_paths(paths, reindex, db)
    return result