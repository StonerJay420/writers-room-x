"""Moodboard tag extractor agent.

Extracts visual tags and prompts from a scene for artists to use as
inspiration. This stub returns a list of tags and prompts.
"""

from typing import Dict, List


def make_moodboard(scene_text: str, model: str) -> Dict:
    tags = ["neon decay", "rusted cathedral", "blood-haloed sunrise", "smoldering ruins", "cybernetic blossoms"]
    prompts = [
        "A futuristic city bathed in neon and shadow, with crumbling cathedrals and crimson skies.",
        "A lone figure stands amid smoldering ruins as cybernetic blossoms grow from the debris.",
        "An eerie sunrise halos a battlefield, illuminating rusted metal and lingering fog."
    ]
    return {"tags": tags, "prompts": prompts}