"""Reviewer Persona Pack agent produces targeted critiques.

This agent roleplays as a specific reviewer persona (e.g. hostile
reviewer, genre purist, film producer) and provides a brief critique
along with a letter grade from A to F. The critique should be no more
than 500 words. This stub returns a fixed critique and grade for
demonstration purposes.
"""

from typing import Dict


async def run_reviewer_pack(scene_text: str, persona: str, model: str) -> Dict:
    """Generate a persona-driven critique.

    :param scene_text: text of the scene
    :param persona: reviewer persona type
    :param model: LLM model identifier (unused in stub)
    :return: dict with persona, critique and grade
    """
    critique = (
        f"As a {persona}, this scene demonstrates solid pacing but lacks the depth I expect. "
        "The dialogue hints at larger stakes yet fails to fully engage my critical sensibilities."
    )
    grade = "B"
    return {"persona": persona, "critique": critique, "grade": grade}