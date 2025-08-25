"""Supervisor agent orchestrates other agents and composes variants.

The supervisor agent plans which sub-agents to run based on the requested
agents and the edge intensity, executes them in sequence, and aggregates
their outputs into a unified result.
"""

from typing import Dict, List

from ..utils.config_loader import load_metrics_cfg, load_project_cfg
from .lore_archivist import run_lore_archivist
from .grim_editor import run_grim_editor
from .tone_metrics import run_tone_metrics
from .red_team import run_red_team
from .dialogue_demon import run_dialogue_demon
from .pacing_surgeon import run_pacing_surgeon


async def run_supervisor(
    scene_text: str,
    scene_meta: Dict[str, any],
    metrics_config: Dict,
    edge_intensity: int,
    requested_agents: List[str],
) -> Dict:
    """Stub implementation of the supervisor agent.

    :param scene_text: text of the scene
    :param scene_meta: metadata for the scene
    :param metrics_config: configuration for metrics targets
    :param edge_intensity: edge dial controlling red-team intensity
    :param requested_agents: list of agent names to run
    :return: structured supervisor result with variants, receipts, and rationales
    """
    # Load configs for metrics and project
    try:
        metrics_cfg = load_metrics_cfg()
    except Exception:
        metrics_cfg = {}
    try:
        project_cfg = load_project_cfg()
    except Exception:
        project_cfg = {}
    banned = project_cfg.get("banned_global", [])
    # Initialize structures
    plan = {
        "tasks": [{"agent": name} for name in requested_agents],
        "success_criteria": [
            "no_canon_violations",
            "metrics_within_targets",
            "diffs_valid",
        ],
    }
    variants: Dict[str, Dict] = {}
    receipts: List[Dict] = []
    rationales: Dict[str, str | List[str]] = {}
    # Always include safe variant (grim editor + tone metrics)
    safe_diff = ""
    safe_text = scene_text
    # Run selected agents
    for agent_name in requested_agents:
        if agent_name == "lore_archivist":
            lore_result = await run_lore_archivist(scene_text, scene_meta, None, "reasoner-1")
            receipts.extend(lore_result.get("receipts", []))
            # Record rationales from lore if any
            rationales[agent_name] = lore_result.get("diff", "")
        elif agent_name == "grim_editor":
            grim_result = await run_grim_editor(scene_text, {}, "stylist-1")
            safe_diff = grim_result.get("diff", "")
            rationales[agent_name] = grim_result.get("rationale", [])
        elif agent_name == "tone_metrics":
            tone_result = await run_tone_metrics(scene_text, metrics_cfg, "critic-1")
            # Might adjust diff or metrics; stub returns diff
            safe_diff = tone_result.get("diff", "")
            rationales[agent_name] = []
        elif agent_name == "dialogue_demon":
            dialogue_result = await run_dialogue_demon(scene_text, {}, "stylist-1")
            # Use dialogue demon diff to build safe variant
            safe_diff = dialogue_result.get("diff", "")
            rationales[agent_name] = dialogue_result.get("rationale", [])
        elif agent_name == "pacing_surgeon":
            pacing_result = await run_pacing_surgeon(scene_text, metrics_cfg, "reasoner-1")
            safe_diff = pacing_result.get("diff", "")
            rationales[agent_name] = pacing_result.get("rationale", [])
        elif agent_name == "plot_twister":
            # Compute a placeholder story_percent based on chapter and order
            try:
                chapter = scene_meta.get("chapter", 1)
                order = scene_meta.get("order_in_chapter", 1)
                # naive percent: chapter * 10 + order
                story_percent = float(chapter * 10 + order)
            except Exception:
                story_percent = 0.0
            from .plot_twister import run_plot_twister  # avoid circular
            twists = await run_plot_twister(scene_meta, story_percent, {}, "reasoner-1")
            # Attach twists to supervisor result under variants key
            variants.setdefault("plot_twister", {})["twists"] = twists.get("twists", [])
            rationales[agent_name] = []
        elif agent_name == "red_team" and edge_intensity > 0:
            red = await run_red_team(scene_text, edge_intensity, banned, "stylist-1")
            variants["red_team"] = {
                "diff": red.get("diff", ""),
                "text": scene_text,
            }
            rationales[agent_name] = red.get("rationale", [])
        else:
            # Unknown agent: skip
            rationales[agent_name] = "Agent not implemented"
    # Build safe variant
    variants["safe"] = {"diff": safe_diff, "text": scene_text}
    # Bold variant same as safe for now
    if "bold" in requested_agents:
        variants["bold"] = {"diff": safe_diff, "text": scene_text}
    # Stub debate: each agent critiques others once
    from datetime import datetime
    debate_messages = []
    for agent_name in requested_agents:
        debate_messages.append(
            {
                "agent": agent_name,
                "text": f"{agent_name} debate stub: No real critique implemented.",
                "ts": datetime.utcnow().isoformat() + "Z",
            }
        )
    # Persist transcript
    scene_id = scene_meta.get("id") or scene_meta.get("scene_id")
    try:
        if scene_id:
            import json
            from pathlib import Path
            debate_dir = Path("artifacts/debate")
            debate_dir.mkdir(parents=True, exist_ok=True)
            with open(debate_dir / f"{scene_id}.json", "w", encoding="utf-8") as f:
                json.dump({"messages": debate_messages}, f)
    except Exception:
        pass
    return {
        "plan": plan,
        "variants": variants,
        "receipts": receipts,
        "rationales": rationales,
        "debate": debate_messages,
    }