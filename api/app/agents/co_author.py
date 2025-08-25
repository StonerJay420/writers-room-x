"""Co-author persona agent.

Rewrites a scene in the style of a selected persona. This stub returns a
simple diff and rationale. It uses the persona configuration to modify
the tone. Real implementations would call a language model using the
persona's temperature and style.
"""

from typing import Dict, List
import difflib


def run_co_author(scene_text: str, persona_key: str, persona_cfg: Dict, model: str) -> Dict:
    # Create a pseudo rewrite by appending persona label
    label = persona_cfg.get("label", persona_key).title()
    rewritten = scene_text + f"\n\n<!-- Rewritten in the style of {label} -->"
    diff_lines = list(
        difflib.unified_diff(
            scene_text.splitlines(keepends=True),
            rewritten.splitlines(keepends=True),
            fromfile="original", tofile="rewritten", lineterm="",
        )
    )
    diff_text = "\n".join(diff_lines)
    rationale = [f"Adopted the {label} tone with heightened emotional imagery."]
    return {"diff": diff_text, "rationale": rationale, "persona": persona_key}