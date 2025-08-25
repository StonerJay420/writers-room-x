"""Tone & Metrics agent evaluates a passage against style targets.

This agent computes metrics before and after applying suggested edits to
encourage alignment with configured targets. The diff may be empty if the
passage already falls within acceptable ranges.
"""

from typing import Dict

from ..metrics.metrics import report
from ..utils.diff import make_unified_diff


async def run_tone_metrics(scene_text: str, metrics_yaml: Dict, model: str) -> Dict:
    """Stub implementation of the tone & metrics agent.

    :param scene_text: original scene text
    :param metrics_yaml: metrics configuration loaded from YAML
    :param model: model name to use for suggestions
    :return: metrics before/after and a diff
    """
    before = report(scene_text, metrics_yaml)
    # No changes applied in stub
    after = before
    diff = make_unified_diff(scene_text, scene_text, "scene.md")
    return {"metrics_before": before, "metrics_after": after, "diff": diff}