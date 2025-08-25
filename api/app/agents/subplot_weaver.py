"""Subplot weaver agent.

Proposes a subplot thread through multiple scenes. This stub selects a
handful of scenes following the seed scene ID and constructs a fake
description.
"""

from typing import Dict, List
import random


def run_subplot(manuscript_context: Dict, seed_scene_id: str, model: str, span: int = 4) -> Dict:
    # Generate anchor scenes by incrementing scene numbers; in practice this
    # would involve story analysis.
    anchors = [f"{seed_scene_id}_p{i}" for i in range(span)]
    description = (
        f"A subplot following {seed_scene_id} as threads converge on hidden motives "
        f"and alliances shift across {span} scenes."
    )
    subplot_id = f"sp_{random.randint(1, 999):03d}"
    return {"subplot_id": subplot_id, "description": description, "anchor_scenes": anchors}