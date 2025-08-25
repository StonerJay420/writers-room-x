"""VoiceChoice model definition.

Stores selections made during voice simulation runs. Each entry records
the scene ID, line identifier and the user's chosen variant (A/B/C).
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey

from ..db import Base


class VoiceChoice(Base):
    """SQLAlchemy model for a voice choice selection."""

    __tablename__ = "voice_choices"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    scene_id: str = Column(String, ForeignKey("scenes.id"), nullable=False)
    line_id: str = Column(String, nullable=False)
    choice: str = Column(String, nullable=False)  # e.g. "A", "B", "C"
    selected_at: datetime = Column(DateTime, default=datetime.utcnow)

    def __repr__(self) -> str:
        return f"<VoiceChoice id={self.id!r} scene_id={self.scene_id!r} line_id={self.line_id!r} choice={self.choice!r}>"