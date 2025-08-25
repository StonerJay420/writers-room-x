"""Ingestion service for indexing codex and manuscript files.

This module implements the logic behind the `/ingest/index` endpoint. It
recursively walks provided directories, parses manuscript scene IDs from
filenames, stores or updates Scene records in the database, chunks and
embeds text, and writes embeddings to Chroma.
"""

import os
import uuid
from pathlib import Path
from typing import Dict, Iterable, List, Tuple

from sqlalchemy.orm import Session

from ..models import Scene
from ..rag.chunker import chunk_markdown
from ..rag.embeddings import embed_texts
from ..rag.chroma_client import upsert


def parse_scene_id(path: Path) -> Tuple[str, int]:
    """Parse a manuscript filename into a scene ID and chapter number.

    Expected pattern: `manuscript/chXX/chXX_sYY.md` where XX is chapter and YY
    is scene order. Leading zeros are included in the ID.
    """
    parts = path.parts
    # Assume structure .../manuscript/chXX/chXX_sYY.md
    if len(parts) >= 3:
        chapter_part = parts[-2]
        scene_file = parts[-1]
        try:
            ch_num = int(chapter_part.replace("ch", ""))
        except ValueError:
            ch_num = 0
        scene_id = scene_file.replace(".md", "")
        return scene_id, ch_num
    return str(uuid.uuid4()), 0


async def ingest_paths(paths: List[str], reindex: bool, db: Session) -> Dict[str, int]:
    """Index markdown documents into the database and Chroma.

    :param paths: list of directory paths to process
    :param reindex: whether to recreate embeddings for existing documents
    :param db: database session
    :return: counts of indexed documents and scenes
    """
    import logging
    logger = logging.getLogger("api.ingest")
    indexed_docs = 0
    scenes_created = 0
    for root in paths:
        logger.info(f"Ingestion started", extra={"route": "/ingest/index"})
        for dirpath, _, filenames in os.walk(root):
            for filename in filenames:
                if not filename.endswith(".md"):
                    continue
                file_path = Path(dirpath) / filename
                content = file_path.read_text(encoding="utf-8")
                collection = "codex_docs"
                scene_id = None
                chapter = None
                # Determine if this is a manuscript scene
                if "manuscript" in file_path.parts:
                    scene_id, chapter = parse_scene_id(file_path)
                    collection = "manuscript_scenes"
                    # Upsert Scene row
                    scene = db.query(Scene).filter(Scene.id == scene_id).first()
                    if scene is None:
                        scene = Scene(
                            id=scene_id,
                            chapter=chapter,
                            order_in_chapter=int(scene_id.split("_s")[-1]) if "_s" in scene_id else 0,
                            pov=None,
                            location=None,
                            text_path=str(file_path),
                        )
                        db.add(scene)
                        scenes_created += 1
                    else:
                        if reindex:
                            scene.text_path = str(file_path)
                    db.commit()
                # Chunk and embed
                chunks = chunk_markdown(content)
                texts = [c["text"] for c in chunks]
                try:
                    embeddings = embed_texts(texts).tolist()
                except Exception:
                    embeddings = [[0.0] * 384 for _ in texts]  # fallback dummy vectors
                metadatas = []
                ids = []
                for chunk in chunks:
                    meta = {
                        "source_path": str(file_path),
                        "start_line": chunk["start_line"],
                        "end_line": chunk["end_line"],
                    }
                    if scene_id:
                        meta["scene_id"] = scene_id
                        meta["chapter"] = chapter
                    metadatas.append(meta)
                    ids.append(f"{file_path.stem}_{chunk['start_line']}_{chunk['end_line']}")
                # Upsert to Chroma asynchronously
                await upsert(collection, embeddings, metadatas, ids)
                indexed_docs += 1
        logger.info(f"Ingestion finished", extra={"route": "/ingest/index"})
    return {"indexed_docs": indexed_docs, "scenes": scenes_created}