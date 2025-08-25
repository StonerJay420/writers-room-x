"""POV flip agent.

Rewrites a scene from another character's point of view and returns the
alternate text and a unified diff. This stub appends a note about the
new POV and generates a diff accordingly.
"""

from typing import Dict
import difflib


def run_pov_flip(original_scene_text: str, new_character_id: str, model: str) -> Dict:
    alt = original_scene_text + f"\n\n<!-- POV of {new_character_id} -->"
    diff_lines = list(
        difflib.unified_diff(
            original_scene_text.splitlines(keepends=True),
            alt.splitlines(keepends=True),
            fromfile="original",
            tofile="pov_flip",
            lineterm="",
        )
    )
    return {
        "alt_text": alt,
        "diff": "\n".join(diff_lines),
        "notes": f"Shifts perspective to {new_character_id}, altering emotional framing."
    }