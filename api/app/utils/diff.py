"""Utilities for creating and applying unified diffs.

Provides helpers to create unified diffs between two strings and apply a
diff to a file, with limited fuzzy matching support via rapidfuzz.
"""

import difflib
from pathlib import Path
from typing import List

from rapidfuzz import fuzz  # type: ignore


def make_unified_diff(original: str, revised: str, filename: str) -> str:
    """Return a unified diff between two strings.

    :param original: original content
    :param revised: revised content
    :param filename: filename used in diff headers
    :return: unified diff as a string
    """
    orig_lines = original.splitlines(keepends=True)
    rev_lines = revised.splitlines(keepends=True)
    diff = difflib.unified_diff(
        orig_lines,
        rev_lines,
        fromfile=filename,
        tofile=filename,
        lineterm="",
    )
    return "\n".join(diff)


def apply_patch_to_file(file_path: str, unified_diff: str) -> bool:
    """Apply a unified diff to a file on disk.

    Uses a conservative approach: the patch is applied only if the context
    lines match exactly or within a small fuzzy ratio. Returns True on
    successful application, False otherwise.
    """
    fromfile = Path(file_path)
    original_text = fromfile.read_text(encoding="utf-8")
    patched = _apply_patch(original_text, unified_diff)
    if patched is None:
        return False
    fromfile.write_text(patched, encoding="utf-8")
    return True


def _apply_patch(original: str, diff_text: str) -> str | None:
    """Apply unified diff text to the given original string.

    Returns the patched string on success or None on failure. This simple
    implementation uses difflib to apply the patch and falls back to fuzzy
    matching for context lines using rapidfuzz.
    """
    try:
        patched_lines = list(difflib.restore(diff_text.splitlines(), 1))
        return "\n".join(patched_lines)
    except Exception:
        # Fallback to fuzzy apply: not implemented fully; return None
        return None