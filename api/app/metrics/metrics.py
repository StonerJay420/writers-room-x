"""Style and readability metrics.

This module provides functions to compute various textual metrics used to
evaluate manuscript passages. The functions are written to be side-effect
free and easily testable. The `report` function compares actual values to
target bands specified in a configuration and returns a structured result.
"""

from functools import lru_cache
from typing import Dict, List, Tuple

import textstat  # type: ignore

try:
    import spacy  # type: ignore
    _NLP = spacy.load("en_core_web_sm")  # may raise if not downloaded
except Exception:
    _NLP = None


def compute_readability(text: str) -> Dict[str, float]:
    """Compute readability metrics for a passage.

    Currently returns only the Flesch reading ease score.
    """
    flesch = textstat.flesch_reading_ease(text)
    return {"flesch": float(flesch)}


def avg_sentence_length(text: str) -> float:
    """Return the average sentence length in words."""
    sentences = [s.strip() for s in text.split(".") if s.strip()]
    if not sentences:
        return 0.0
    total_words = sum(len(s.split()) for s in sentences)
    return total_words / len(sentences)


def pos_distribution(text: str) -> Dict[str, float]:
    """Compute the distribution of parts of speech.

    Returns the ratio of nouns, verbs, adjectives, adverbs, pronouns, and
    other tokens relative to the total token count.
    """
    if _NLP is None:
        return {key: 0.0 for key in ["nouns", "verbs", "adjectives", "adverbs", "pronouns", "other"]}
    doc = _NLP(text)
    counts = {"nouns": 0, "verbs": 0, "adjectives": 0, "adverbs": 0, "pronouns": 0, "other": 0}
    for token in doc:
        if token.pos_ == "NOUN":
            counts["nouns"] += 1
        elif token.pos_ == "VERB":
            counts["verbs"] += 1
        elif token.pos_ == "ADJ":
            counts["adjectives"] += 1
        elif token.pos_ == "ADV":
            counts["adverbs"] += 1
        elif token.pos_ == "PRON":
            counts["pronouns"] += 1
        else:
            counts["other"] += 1
    total = sum(counts.values()) or 1
    return {k: v / total for k, v in counts.items()}


def active_verb_ratio(text: str) -> float:
    """Compute the ratio of active verbs to total verbs.

    Active verbs are those with POS tag "VERB" and not labeled as auxiliary.
    """
    if _NLP is None:
        return 0.0
    doc = _NLP(text)
    verbs = [token for token in doc if token.pos_ == "VERB"]
    if not verbs:
        return 0.0
    active = [v for v in verbs if v.tag_ not in ("MD",) and v.dep_ != "aux"]
    return len(active) / len(verbs)


def report(text: str, metrics_cfg: Dict[str, Dict[str, Tuple[float, float]]]) -> Dict[str, Dict]:
    """Compute a metrics report against target ranges.

    :param text: the passage to analyse
    :param metrics_cfg: mapping of metric names to (min, max) target tuples
    :return: dictionary containing actual values, targets, and status
    """
    results = {}
    # Compute metrics
    readability = compute_readability(text)
    avg_len = avg_sentence_length(text)
    pos_dist = pos_distribution(text)
    active_ratio = active_verb_ratio(text)
    computed = {
        "flesch": readability["flesch"],
        "avg_sentence_length": avg_len,
        "active_verb_ratio": active_ratio,
    }
    # Compare to targets
    for metric_name, value in computed.items():
        target = metrics_cfg.get(metric_name, {})
        min_val, max_val = target.get("min", 0), target.get("max", 100)
        if value < min_val:
            status = "red"
        elif value > max_val:
            status = "red"
        elif value < (min_val + max_val) / 2:
            status = "yellow"
        else:
            status = "green"
        results[metric_name] = {
            "actual": value,
            "target": {"min": min_val, "max": max_val},
            "status": status,
        }
    return results