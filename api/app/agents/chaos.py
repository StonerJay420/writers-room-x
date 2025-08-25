"""Generative chaos agent.

Produces a list of disruptive "what if" ideas to challenge the narrative
status quo. This stub outputs simple placeholder ideas based on the
requested number of provocations.
"""

from typing import Dict, List


def run_chaos(scene_text: str, model: str, n: int = 8) -> Dict:
    """Generate provocative what-if moments for a scene.

    :param scene_text: The text of the scene to base the provocations on.
    :param model: LLM model identifier (ignored in this stub).
    :param n: Number of ideas to generate.
    :return: Dictionary with a ``wtf_moments`` list.
    """
    count = max(5, min(n, 12))
    # Predefined provocative prompts. If more are requested than provided,
    # additional generic prompts will be appended.
    predefined = [
        "What if an unseen ally reveals themselves at the last moment?",
        "What if the scene's setting radically changes to an unexpected location?",
        "What if the protagonist's deepest secret is exposed here?",
        "What if the antagonist joins forces with the heroes?",
        "What if a natural disaster interrupts the confrontation?",
        "What if a time jump occurs, altering character dynamics?",
        "What if a crucial item is destroyed unexpectedly?",
        "What if a major character swaps allegiances?",
        "What if reality is revealed to be an illusion?",
        "What if a mysterious figure warns of a greater threat?",
        "What if the story takes place in a different timeline?",
        "What if the hero loses their memory at this moment?",
    ]
    # Ensure we return exactly ``count`` ideas. If more than available,
    # repeat generic provocations.
    if count <= len(predefined):
        ideas = predefined[:count]
    else:
        ideas = predefined + [f"What if something completely unexpected happens #{i}?" for i in range(count - len(predefined))]
    return {"wtf_moments": ideas}
