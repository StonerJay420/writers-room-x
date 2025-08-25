"""Report generation endpoints.

This module defines endpoints under `/reports` for generating HTML or JSON
reports from the stored metrics. Currently, these are stub implementations.
"""

from fastapi import APIRouter, Depends
import logging
from typing import Dict, List

from ..deps import get_db
from ..services.beatmap_service import compute_beatmap
from ..models import Scene, VoiceChoice
from ..utils.config_loader import load_metrics_cfg
from ..metrics.metrics import report as compute_report

router = APIRouter()


@router.get("/chapter/{chapter_id}")
async def get_chapter_report(chapter_id: int, db=Depends(get_db)) -> Dict:
    """Return an enhanced chapter report.

    Aggregates scene metrics, dialogue percentages and pacing distribution
    for the given chapter. Returns both HTML and JSON data structures.
    """
    logger = logging.getLogger("api.report")
    logger.info("Chapter report generated", extra={"route": "/reports/chapter", "chapter": chapter_id})
    # Fetch scenes in chapter
    scenes = db.query(Scene).filter(Scene.chapter == chapter_id).order_by(Scene.order_in_chapter).all()
    metrics_cfg = {}
    try:
        metrics_cfg = load_metrics_cfg()
    except Exception:
        pass
    scene_entries: List[Dict] = []
    all_flesch = []
    all_avg_sent_len = []
    dialogue_percentages = []
    pacing_bins = {"short": 0, "medium": 0, "long": 0}
    # Compute metrics for each scene
    for s in scenes:
        try:
            text = open(s.text_path, encoding="utf-8").read()
        except Exception:
            text = ""
        metrics = compute_report(text, metrics_cfg)
        flesch = metrics.get("flesch", {}).get("actual", 0)
        avg_len = metrics.get("avg_sentence_length", {}).get("actual", 0)
        all_flesch.append(flesch)
        all_avg_sent_len.append(avg_len)
        # Dialogue percentage
        lines = text.splitlines()
        dialogue_lines = [ln for ln in lines if ln.lstrip().startswith("\"") or ln.lstrip().startswith("—") or ln.lstrip().startswith("-")]
        pct = (len(dialogue_lines) / len(lines) * 100) if lines else 0.0
        dialogue_percentages.append(pct)
        # Pacing bins
        if avg_len < 8:
            pacing_bins["short"] += 1
        elif avg_len <= 18:
            pacing_bins["medium"] += 1
        else:
            pacing_bins["long"] += 1
        scene_entries.append({"id": s.id, "metrics": metrics})
    # Aggregates
    def _avg(lst: List[float]) -> float:
        return sum(lst) / len(lst) if lst else 0.0
    metrics_aggregate = {
        "flesch_avg": round(_avg(all_flesch), 2),
        "avg_sentence_len": round(_avg(all_avg_sent_len), 2),
    }
    dialogue_pct_avg = round(_avg(dialogue_percentages), 2)
    # Reviewer summary: count grades from voice choices (stub default 0)
    reviewer_summary = {"A": 0, "B": 0, "C": 0, "D": 0, "F": 0}
    # HTML rendering (basic table)
    html_rows = []
    for entry in scene_entries:
        html_rows.append(f"<tr><td>{entry['id']}</td><td>{entry['metrics']['flesch']['actual']:.2f}</td><td>{entry['metrics']['avg_sentence_length']['actual']:.2f}</td></tr>")
    html_table = """<table border="1"><thead><tr><th>Scene</th><th>Flesch</th><th>Avg Sent Len</th></tr></thead><tbody>{rows}</tbody></table>""".format(
        rows="".join(html_rows)
    )
    html = f"<html><body><h1>Chapter {chapter_id} Report</h1>{html_table}</body></html>"
    return {
        "chapter": chapter_id,
        "scenes": scene_entries,
        "metrics_aggregate": metrics_aggregate,
        "dialogue_pct_avg": dialogue_pct_avg,
        "pacing_distribution": pacing_bins,
        "reviewer_summary": reviewer_summary,
        "html": html,
    }


@router.get("/beatmap")
def get_beatmap(db=Depends(get_db)) -> dict:
    """Return the beatmap timeline for the entire story.

    Computes the cumulative percentage position of each scene and marks
    reversal windows as defined in the project configuration.
    """
    return compute_beatmap(db)