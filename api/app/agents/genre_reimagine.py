"""Genre reimagination agent.

Produces a reimagined version of a scene in a different genre. This stub
returns the original scene text wrapped in genre markers and a rationale.
"""

from typing import Dict

ALLOWED_GENRES = ["noir", "horror", "romance", "farce", "epic_fantasy", "literary"]


def run_genre_reimagine(scene_text: str, genre: str, model: str) -> Dict:
    if genre not in ALLOWED_GENRES:
        raise ValueError("Invalid genre")
    label = genre.replace("_", " ").title()
    text = f"[{label} Version]\n\n" + scene_text + f"\n\n// End of {label} version"
    rationale = f"Reimagined the scene as {label}, adjusting tone, pacing and imagery accordingly."
    return {"label": genre, "text": text, "rationale": rationale}