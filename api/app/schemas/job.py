"""Pydantic schemas for jobs."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class JobBase(BaseModel):
    scene_id: str
    status: str
    agents_json: Optional[str] = None
    result_json: Optional[str] = None


class JobCreate(JobBase):
    id: Optional[str] = None


class JobRead(JobBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True