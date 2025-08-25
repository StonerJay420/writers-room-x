"""Character Voice Simulator agent.

This agent generates A/B/C variants for dialogue lines within a scene,
tailored to each character's voice preferences. It also allows the
application to record which variant the user selects for future runs.
The stub implementation returns the original dialogue as variants.
"""

from typing import Dict, List


def _extract_dialogue_lines(scene_text: str) -> List[tuple[int, str]]:
    """Extract dialogue lines and return a list of (line_number, text).

    Dialogue lines are identified by starting with a quote or em dash.
    """
    lines = scene_text.splitlines()
    result = []
    for idx, line in enumerate(lines, start=1):
        stripped = line.lstrip()
        if stripped.startswith("\"") or stripped.startswith("—") or stripped.startswith("-"):
            result.append((idx, line))
    return result


async def simulate_voice(scene_text: str, character_meta: Dict, model: str) -> Dict:
    """Generate A/B/C variants for each dialogue line.

    :param scene_text: full scene text
    :param character_meta: metadata for characters (unused in stub)
    :param model: model name (unused in stub)
    :return: dict with a list of lines containing id, original and variants
    """
    dialogue_lines = _extract_dialogue_lines(scene_text)
    lines_out = []
    for line_num, original in dialogue_lines:
        line_id = f"L{line_num}"
        variants = {"A": original, "B": original, "C": original}
        lines_out.append({"line_id": line_id, "original": original, "variants": variants})
    return {"lines": lines_out}