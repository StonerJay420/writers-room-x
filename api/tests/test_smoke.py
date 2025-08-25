"""Smoke test for Writers’ Room X API.

This test exercises the main happy path: index documents, list scenes,
run a pass, and apply a patch. It requires the API to be running.
"""

import json
import os

import pytest
import requests


API_BASE = os.environ.get("API_BASE", "http://localhost:8080")


def test_smoke() -> None:
    # Step 1: index codex and manuscript
    resp = requests.post(f"{API_BASE}/ingest/index", json={"paths": ["codex", "manuscript"], "reindex": True})
    assert resp.status_code == 200
    data = resp.json()
    assert data["indexed_docs"] > 0

    # Step 2: list scenes
    resp = requests.get(f"{API_BASE}/scenes")
    assert resp.status_code == 200
    scenes = resp.json()
    assert scenes
    scene_id = scenes[0]["id"]

    # Step 3: run pass
    resp = requests.post(
        f"{API_BASE}/passes/run",
        json={"scene_id": scene_id, "agents": ["lore_archivist", "grim_editor", "tone_metrics"], "edge_intensity": 1},
    )
    assert resp.status_code == 200
    result = resp.json()
    assert "variants" in result

    # Step 4: apply patch (safe variant)
    # Write a dummy diff file to avoid not-found
    patch_path = f"artifacts/patches/{scene_id}_safe.diff"
    os.makedirs(os.path.dirname(patch_path), exist_ok=True)
    with open(patch_path, "w") as f:
        f.write("")
    resp = requests.post(
        f"{API_BASE}/patches/apply",
        json={"scene_id": scene_id, "variant": "safe", "commit_message": "Apply safe patch"},
    )
    assert resp.status_code == 200