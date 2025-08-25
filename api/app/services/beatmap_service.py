"""Beatmap service computes a story timeline with reversal markers.

The beatmap represents each scene's position within the overall story as
a percentage based on word counts. It can mark points near configured
reversal windows (e.g. 8–11% and 50%) and returns a list of scenes with
their computed percent and markers.
"""

from pathlib import Path
from typing import Dict, List

from sqlalchemy.orm import Session

from ..models import Scene
from ..utils.config_loader import load_project_cfg


def compute_beatmap(db: Session) -> Dict[str, List[Dict]]:
    """Compute the beatmap for all scenes in the database.

    :param db: database session
    :return: dict with a list of scene entries containing id, chapter, percent and markers
    """
    scenes = db.query(Scene).order_by(Scene.chapter, Scene.order_in_chapter).all()
    # Compute total word count across all scenes
    total_words = 0
    scene_word_counts: List[int] = []
    for scene in scenes:
        try:
            text = Path(scene.text_path).read_text(encoding="utf-8")
            word_count = len(text.split())
        except Exception:
            word_count = 0
        scene_word_counts.append(word_count)
        total_words += word_count
    cumulative = 0
    entries = []
    project_cfg = load_project_cfg()
    reversal_windows = project_cfg.get("chapter_reversal_percent", [8, 11, 50])
    for scene, count in zip(scenes, scene_word_counts):
        cumulative += count
        percent = (cumulative / total_words) * 100 if total_words else 0.0
        markers: List[str] = []
        # Mark if percent within any window range (8-11 or exactly 50)
        if reversal_windows and len(reversal_windows) >= 3:
            low_start, low_end, mid = reversal_windows[0], reversal_windows[1], reversal_windows[2]
        else:
            low_start, low_end, mid = 8, 11, 50
        if low_start <= percent <= low_end:
            markers.append("reversal")
        if abs(percent - mid) < 1.0:
            markers.append("midpoint")
        entries.append(
            {
                "scene_id": scene.id,
                "chapter": scene.chapter,
                "percent": round(percent, 2),
                "markers": markers,
            }
        )
    return {"scenes": entries}