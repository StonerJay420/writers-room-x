"""Pydantic schemas for scenes.

These schemas define the request and response models for scene operations.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class SceneBase(BaseModel):
    chapter: int
    order_in_chapter: int
    pov: Optional[str] = None
    location: Optional[str] = None
    text_path: str


class SceneCreate(SceneBase):
    id: Optional[str] = None


class SceneRead(SceneBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True