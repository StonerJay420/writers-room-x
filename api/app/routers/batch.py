"""Batch job endpoints for running passes on multiple scenes.

This router implements a simple in‑memory job queue for running agent passes
on multiple scenes. Each job is identified by a UUID and tracks status
information for each scene. The underlying pass execution is simulated
immediately; asynchronous execution is outside the scope of this stub.
"""

from __future__ import annotations

import uuid
from typing import Dict, List
from fastapi import APIRouter, HTTPException, Depends

from ..deps import get_db
from ..models import Scene
import asyncio
from ..services.pass_service import run_pass


router = APIRouter()

JobItem = Dict[str, object]
Job = Dict[str, object]

# In‑memory job store {job_id: job_dict}
_jobs: Dict[str, Job] = {}


@router.post("/passes/run_batch")
def run_batch_endpoint(payload: dict, db=Depends(get_db)) -> dict:
    """Run agent passes on multiple scenes.

    Request body:
    ```json
    { "scene_ids": ["ch01_s01", "ch01_s02"], "agents": ["lore_archivist"], "edge_intensity": 1 }
    ```
    Returns a job identifier that can be queried for progress. This stub
    executes the passes immediately and returns `done` statuses.
    """
    scene_ids: List[str] = payload.get("scene_ids") or []
    agents: List[str] = payload.get("agents") or []
    edge_intensity: int = payload.get("edge_intensity", 1)
    if not scene_ids or not agents:
        raise HTTPException(status_code=400, detail="scene_ids and agents are required")
    # Validate scenes exist
    for sid in scene_ids:
        if not db.query(Scene).filter(Scene.id == sid).first():
            raise HTTPException(status_code=404, detail=f"Scene {sid} not found")
    job_id = str(uuid.uuid4())
    items: List[JobItem] = []
    for sid in scene_ids:
        # Simulate run_pass for each scene
        try:
            # run_pass is async; run synchronously here using asyncio
            result = asyncio.run(run_pass(sid, agents, edge_intensity, db, edge_overrides=None))
            status = "done"
        except Exception as exc:
            result = {"error": str(exc)}
            status = "error"
        items.append({"scene_id": sid, "status": status, "result": result})
    _jobs[job_id] = {"job_id": job_id, "items": items}
    return {"job_id": job_id}


@router.get("/batch/{job_id}")
def get_batch_status(job_id: str) -> dict:
    """Return the status of a batch job.

    If the job ID is unknown, a 404 error is returned. Jobs persist only in
    memory for the lifetime of the process.
    """
    job = _jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job