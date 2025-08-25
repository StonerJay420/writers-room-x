"""Client wrapper for Chroma vector database.

This module implements a simple HTTP client for interacting with a running
Chroma server. The functions defined here abstract away the API details
for upserting embeddings and querying collections.

Chroma exposes an HTTP API on configurable host and port; see the Chroma
documentation for more details.
"""

from typing import Any, Dict, Iterable, List, Optional
import httpx  # type: ignore

from ..config import settings


async def upsert(
    collection: str,
    embeddings: Iterable[Iterable[float]],
    metadatas: List[Dict[str, Any]],
    ids: List[str],
) -> None:
    """Upsert embeddings into a Chroma collection.

    :param collection: Name of the Chroma collection to upsert into.
    :param embeddings: Iterable of embedding vectors.
    :param metadatas: List of metadata dicts corresponding to each vector.
    :param ids: List of unique IDs for each vector.
    """
    url = f"http://{settings.chroma_host}:{settings.chroma_port}/api/v1/collections/{collection}/upsert"
    payload = {"ids": ids, "embeddings": embeddings, "metadatas": metadatas}
    async with httpx.AsyncClient() as client:
        resp = await client.post(url, json=payload, timeout=30)
        resp.raise_for_status()


async def query(
    collection: str,
    query_text: str,
    top_k: int = 4,
    filters: Optional[Dict[str, Any]] = None,
) -> List[Dict]:
    """Query Chroma for similar documents.

    :param collection: Name of the Chroma collection to query.
    :param query_text: The text to embed and search against.
    :param top_k: Maximum number of matches to return.
    :param filters: Optional filter dictionary.
    :return: List of result items with fields such as `text`, `metadata`, and `distance`.
    """
    url = f"http://{settings.chroma_host}:{settings.chroma_port}/api/v1/collections/{collection}/query"
    payload: Dict[str, Any] = {
        "query_texts": [query_text],
        "n_results": top_k,
    }
    if filters:
        payload["where"] = filters
    async with httpx.AsyncClient() as client:
        resp = await client.post(url, json=payload, timeout=30)
        resp.raise_for_status()
        data = resp.json()
        results: List[Dict] = []
        ids = data.get("ids", [[]])[0]
        distances = data.get("distances", [[]])[0]
        metadatas = data.get("metadatas", [[]])[0]
        documents = data.get("documents", [[]])[0]
        for _id, dist, meta, doc in zip(ids, distances, metadatas, documents):
            results.append({"id": _id, "distance": dist, "metadata": meta, "text": doc})
        return results