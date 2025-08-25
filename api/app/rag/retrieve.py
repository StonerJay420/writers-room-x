"""Canonical retrieval utilities.

This module implements retrieval functions for looking up canonical material
with line-range receipts. The retrieval functions always return
metadata including the source file path and line numbers so that diffs
and receipts can be displayed to the user.
"""

from typing import Dict, List, Optional

from ..config import settings
from .chroma_client import query
from .embeddings import embed_texts


async def retrieve_canon(query_text: str, k: int = 12, filters: Optional[Dict] = None) -> List[Dict]:
    """Retrieve canonical snippets related to a query string.

    :param query_text: The natural language query to search the codex.
    :param k: Number of results to return.
    :param filters: Optional metadata filters for Chroma.
    :return: A list of dictionaries containing `text`, `source_path`,
             `start_line`, and `end_line`.
    """
    # Query the codex collection using Chroma
    results = await query("codex_docs", query_text, top_k=k, filters=filters)
    snippets: List[Dict] = []
    for item in results:
        meta = item.get("metadata", {})
        snippets.append(
            {
                "text": item.get("text", ""),
                "source_path": meta.get("source_path", ""),
                "start_line": meta.get("start_line"),
                "end_line": meta.get("end_line"),
            }
        )
    return snippets