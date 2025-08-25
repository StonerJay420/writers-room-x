"""Embedding utilities for RAG.

This module wraps the loading of a sentence-transformers model and exposes a
function for embedding lists of strings into a numerical vector space. The
model is loaded lazily upon first use to avoid incurring startup costs.
"""

from functools import lru_cache
from typing import Iterable, List

import numpy as np  # type: ignore

try:
    from sentence_transformers import SentenceTransformer
except ImportError:  # pragma: no cover - handled gracefully when library unavailable
    SentenceTransformer = None  # type: ignore


@lru_cache()
def _load_model(name: str = "all-MiniLM-L6-v2"):
    """Load and cache the embedding model.

    If the sentence-transformers library is not installed, raises an
    ImportError when called.
    """
    if SentenceTransformer is None:
        raise ImportError(
            "sentence-transformers is required for embeddings but not installed"
        )
    return SentenceTransformer(name)


def embed_texts(texts: List[str]) -> np.ndarray:
    """Embed a list of strings into a 2D NumPy array.

    :param texts: a list of text documents to embed
    :return: a 2D array of shape (len(texts), embedding_dim)
    :raises ImportError: if sentence-transformers is not installed
    """
    model = _load_model()
    embeddings = model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
    return embeddings