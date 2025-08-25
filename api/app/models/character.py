"""Character model definition.

Represents a character appearing in the manuscript, including voice tags and
preferences used by voice simulation and dialogue editing agents.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime

from ..db import Base


class Character(Base):
    """SQLAlchemy model for a character."""

    __tablename__ = "characters"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name: str = Column(String, nullable=False, unique=True)
    voice_tags_json: str = Column(String, nullable=True)
    preferred_words_json: str = Column(String, nullable=True)
    banned_words_json: str = Column(String, nullable=True)
    arc_flags_json: str = Column(String, nullable=True)
    canon_quotes_json: str = Column(String, nullable=True)
    updated_at: datetime = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self) -> str:
        return f"<Character id={self.id!r} name={self.name!r}>"