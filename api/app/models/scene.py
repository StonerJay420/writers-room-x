"""Scene model definition.

Represents a single scene within a manuscript, including metadata such as
chapter number, order, POV character, location, and associated text file.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, Integer, String, DateTime

from ..db import Base


class Scene(Base):
    """SQLAlchemy model for a manuscript scene."""

    __tablename__ = "scenes"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    chapter: int = Column(Integer, nullable=False)
    order_in_chapter: int = Column(Integer, nullable=False)
    pov: str = Column(String, nullable=True)
    location: str = Column(String, nullable=True)
    text_path: str = Column(String, nullable=False)
    beats_json: str = Column(String, nullable=True)
    links_json: str = Column(String, nullable=True)
    created_at: datetime = Column(DateTime, default=datetime.utcnow)
    updated_at: datetime = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self) -> str:
        return f"<Scene id={self.id!r} chapter={self.chapter} order={self.order_in_chapter}>"