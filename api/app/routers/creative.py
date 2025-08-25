"""Creative endpoints for Writers' Room X.

This router exposes a suite of creative AI helpers such as generating
alternative endings, analyzing themes, rewriting scenes in various styles,
mapping symbolism, weaving subplots, flipping point of view, and more.
These endpoints provide simple stub implementations that operate on the
manuscript and codex stored in the database and file system. In a
production environment, each would call a corresponding language model
agent to perform the requested task.
"""

from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..deps import get_db
from ..models.scene import Scene
from ..utils.config_loader import load_personas_cfg

from ..agents.alt_endings import run_alt_endings, save_alt_endings
from ..agents.theme_analyzer import run_theme_analyzer
from ..agents.co_author import run_co_author
from ..agents.genre_reimagine import run_genre_reimagine, ALLOWED_GENRES
from ..agents.symbolism_mapper import map_symbols
from ..agents.dreamscape import run_dreamscape
from ..agents.subplot_weaver import run_subplot
from ..agents.pov_flip import run_pov_flip
from ..agents.dialogue_improv import improv_dialogue
from ..agents.moodboard import make_moodboard
from ..agents.foreshadow_auditor import audit_foreshadow
from ..agents.chaos import run_chaos


router = APIRouter()


def find_project_root() -> Path:
    """Locate the project root by searching upwards for a codex directory.

    Returns the parent directory containing ``codex``. Assumes the codex
    directory lives at the top level of the repository. If not found,
    defaults to the current file's ancestor four levels up.
    """
    current = Path(__file__).resolve()
    for parent in current.parents:
        if (parent / "codex").exists():
            return parent
    # Fallback: assume repo structure up 4 parents: routers/app/api/repo
    return current.parents[4]


def load_codex_context(root: Path) -> Dict[str, str]:
    """Load all codex files into a context dictionary.

    The codex directory contains world-building materials split across
    subfolders. This function walks the tree and reads all files
    (assuming UTF-8 text). The keys of the returned dict are the
    relative paths (e.g. ``locations/undercity.md``) and values are
    the file contents.
    """
    context: Dict[str, str] = {}
    codex_dir = root / "codex"
    if not codex_dir.exists():
        return context
    for path in codex_dir.rglob("*"):
        if path.is_file():
            rel = str(path.relative_to(codex_dir))
            try:
                context[rel] = path.read_text(encoding="utf-8")
            except Exception:
                continue
    return context


def load_manuscript(db: Session) -> str:
    """Concatenate all scene texts into a single manuscript string.

    Reads each scene's ``text_path`` from the database and appends its
    contents in chapter/order sequence. If a file cannot be read it is
    skipped. Scenes are ordered by ``chapter`` then ``order_in_chapter``.
    """
    manuscript_parts: List[str] = []
    scenes = db.query(Scene).order_by(Scene.chapter, Scene.order_in_chapter).all()
    for scene in scenes:
        try:
            with open(scene.text_path, "r", encoding="utf-8") as f:
                manuscript_parts.append(f.read())
        except Exception:
            continue
    return "\n\n".join(manuscript_parts)


def load_manuscript_context(db: Session) -> Dict[str, str]:
    """Return a mapping of scene_id to its text for all scenes."""
    context: Dict[str, str] = {}
    scenes = db.query(Scene).all()
    for scene in scenes:
        try:
            with open(scene.text_path, "r", encoding="utf-8") as f:
                context[scene.id] = f.read()
        except Exception:
            context[scene.id] = ""
    return context


# Request models
class AltEndingsRequest(BaseModel):
    num_variants: int = Field(3, ge=1, le=5, description="Number of alternative endings to generate")
    include_samples: bool = Field(True, description="Include sample paragraphs in the response")


@router.post("/creative/alt_endings")
def create_alt_endings(
    payload: AltEndingsRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Generate canon-consistent alternative endings.

    Loads the entire manuscript and codex context from disk and passes
    them to the ``run_alt_endings`` agent. The resulting variants are
    persisted to ``artifacts/creative/alt_endings``. If ``include_samples``
    is false the sample paragraphs are removed from the response body.
    """
    root = find_project_root()
    codex_ctx = load_codex_context(root)
    manuscript_text = load_manuscript(db)
    result = run_alt_endings(codex_ctx, manuscript_text, model="default", num_variants=payload.num_variants)
    variants: List[Dict] = result.get("variants", [])
    # Optionally strip sample paragraphs
    if not payload.include_samples:
        for variant in variants:
            variant.pop("sample", None)
    # Persist each variant
    save_alt_endings(variants)
    return {"variants": variants}


@router.get("/creative/themes")
def get_themes(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Analyze themes across the manuscript and return an essay summary."""
    root = find_project_root()
    codex_ctx = load_codex_context(root)
    manuscript_text = load_manuscript(db)
    result = run_theme_analyzer(manuscript_text, codex_ctx, model="default")
    return result


class CoAuthorRequest(BaseModel):
    scene_id: str
    persona: str


@router.post("/creative/coauthor")
def rewrite_scene_with_persona(
    payload: CoAuthorRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Rewrite a scene according to a chosen co-author persona.

    Validates the persona key against the personas configuration and
    returns a diff and rationale. The diff applies cleanly against the
    original scene text. Raises a 404 if the scene does not exist or
    a 400 if the persona is unknown.
    """
    personas = load_personas_cfg()
    if payload.persona not in personas:
        raise HTTPException(status_code=400, detail="Invalid persona")
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    result = run_co_author(text, payload.persona, personas[payload.persona], model="default")
    return result


class ReimagineRequest(BaseModel):
    scene_id: str
    genre: str


@router.post("/creative/reimagine")
def reimagine_scene(
    payload: ReimagineRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Reimagine a scene in a different genre and persist the result.

    Validates the genre against a list of allowed genres defined in
    ``ALLOWED_GENRES``. The returned text is saved under
    ``artifacts/creative/reimagine`` with the filename
    ``<scene_id>_<genre>.md``. The rationale is included in the
    response.
    """
    genre = payload.genre
    if genre not in ALLOWED_GENRES:
        raise HTTPException(status_code=400, detail="Invalid genre")
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    # Read the scene text
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    result = run_genre_reimagine(text, genre, model="default")
    # Persist the alternative text to a Markdown file
    root = find_project_root()
    out_dir = root / "artifacts" / "creative" / "reimagine"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{payload.scene_id}_{genre}.md"
    try:
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(result["text"])
    except Exception:
        # Fail silently if we cannot write; still return the data
        pass
    return result


class SymbolismRequest(BaseModel):
    scene_id: str


@router.post("/creative/symbols")
def map_symbolism(
    payload: SymbolismRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Identify existing symbols and suggest new inserts for a scene."""
    # Load scene text
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    root = find_project_root()
    codex_ctx = load_codex_context(root)
    result = map_symbols(text, codex_ctx, model="default")
    return result


class DreamscapeRequest(BaseModel):
    character_id: str


@router.post("/creative/dreamscape")
def create_dreamscape(
    payload: DreamscapeRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Generate a dream sequence for a character and persist it."""
    root = find_project_root()
    codex_ctx = load_codex_context(root)
    result = run_dreamscape(payload.character_id, codex_ctx, model="default")
    # Persist the dream to a Markdown file
    out_dir = root / "artifacts" / "creative" / "dreams"
    out_dir.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    out_path = out_dir / f"{payload.character_id}_{timestamp}.md"
    try:
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(result["sequence"] + "\n\n" + result["interpretation"])
    except Exception:
        pass
    return result


class SubplotRequest(BaseModel):
    seed_scene_id: str
    span: int = Field(4, ge=2, le=10, description="Number of scenes to include in the subplot")


@router.post("/creative/subplot")
def propose_subplot(
    payload: SubplotRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Propose a subplot thread spanning multiple scenes."""
    # Build manuscript context mapping for the agent
    manuscript_ctx = load_manuscript_context(db)
    result = run_subplot(manuscript_ctx, payload.seed_scene_id, model="default", span=payload.span)
    return result


class PovFlipRequest(BaseModel):
    scene_id: str
    new_character_id: str


@router.post("/creative/pov_flip")
def flip_pov(
    payload: PovFlipRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Rewrite a scene from a different character's point of view."""
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    result = run_pov_flip(text, payload.new_character_id, model="default")
    return result


class DialogueImprovRequest(BaseModel):
    scene_id: str
    line_range: Optional[Dict[str, int]] = None
    character_ids: List[str] = Field(default_factory=list)


@router.post("/creative/dialogue_improv")
def improvise_dialogue(
    payload: DialogueImprovRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Generate branching dialogue options for a scene snippet."""
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            lines = f.readlines()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    # Determine the snippet based on the requested line range
    if payload.line_range:
        start = payload.line_range.get("start", 0)
        end = payload.line_range.get("end", len(lines))
        snippet = "".join(lines[start : end + 1])
    else:
        snippet = "".join(lines)
    result = improv_dialogue(snippet, payload.character_ids, model="default", max_branches=3)
    return result


class MoodboardRequest(BaseModel):
    scene_id: str


@router.post("/creative/moodboard")
def extract_moodboard(
    payload: MoodboardRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Extract visual tags and prompts for a scene."""
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    result = make_moodboard(text, model="default")
    return result


class ForeshadowRequest(BaseModel):
    scene_id: str


@router.post("/creative/foreshadow")
def audit_scene_foreshadow(
    payload: ForeshadowRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Audit foreshadowing and suggest earlier insertion points."""
    manuscript_ctx = load_manuscript_context(db)
    result = audit_foreshadow(manuscript_ctx, payload.scene_id, model="default")
    return result


class ChaosRequest(BaseModel):
    scene_id: str
    n: Optional[int] = Field(8, ge=1, le=12)


@router.post("/creative/chaos")
def generate_chaos(
    payload: ChaosRequest = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Generate disruptive what-if provocations."""
    scene = db.query(Scene).filter(Scene.id == payload.scene_id).first()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    try:
        with open(scene.text_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Could not read scene text")
    result = run_chaos(text, model="default", n=payload.n or 8)
    return result
