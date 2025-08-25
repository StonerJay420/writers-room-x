"""Pydantic schemas for characters."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class CharacterBase(BaseModel):
    name: str
    voice_tags_json: Optional[str] = None
    preferred_words_json: Optional[str] = None
    banned_words_json: Optional[str] = None
    arc_flags_json: Optional[str] = None
    canon_quotes_json: Optional[str] = None


class CharacterCreate(CharacterBase):
    id: Optional[str] = None


class CharacterRead(CharacterBase):
    id: str
    updated_at: datetime

    class Config:
        orm_mode = True