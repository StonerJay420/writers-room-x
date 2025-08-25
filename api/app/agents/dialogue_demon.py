"""Dialogue Demon agent rewrites dialogue lines with stronger subtext.

The Dialogue Demon focuses exclusively on spoken dialogue within a scene.
Dialogue is detected as lines enclosed in quotes or starting with an em‑dash.
The agent preserves the original intent and information while amplifying
subtext and enforcing character voice preferences (preferred and banned
words). It produces a unified diff along with a rationale explaining
the changes. This implementation is a stub that does not modify any
dialogue but demonstrates the expected return structure.
"""

from typing import Dict, List

from ..utils.diff import make_unified_diff


def _is_dialogue(line: str) -> bool:
    """Return True if a line appears to contain dialogue.

    Dialogue lines are those that start with a quotation mark or an em dash.
    """
    stripped = line.lstrip()
    return stripped.startswith("\"") or stripped.startswith("—") or stripped.startswith("-")


async def run_dialogue_demon(
    scene_text: str,
    character_meta: Dict,
    model: str,
) -> Dict:
    """Rewrite only the dialogue lines in a scene.

    :param scene_text: original scene text
    :param character_meta: metadata about characters (preferred/banned words)
    :param model: LLM model identifier (unused in stub)
    :return: unified diff and rationale list
    """
    # Split into lines
    lines = scene_text.splitlines()
    revised_lines: List[str] = []
    # Stub: do not alter dialogue; copy original lines
    for line in lines:
        revised_lines.append(line)
    original = scene_text
    revised = "\n".join(revised_lines)
    diff = make_unified_diff(original, revised, "scene.md")
    rationale = [
        "Dialogue Demon is not yet implemented; no dialogue edits were made.",
        "Future implementation will rewrite only spoken lines to enhance subtext.",
        "Preferred and banned words will be enforced per character.",
    ]
    return {"diff": diff, "rationale": rationale}