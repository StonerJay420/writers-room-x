"""Job model definition.

Represents a run of one or more agents on a scene. Jobs track status and
results of passes for later inspection. This table can be extended with
additional fields as the project evolves.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey

from ..db import Base


class Job(Base):
    """SQLAlchemy model for a processing job on a scene."""

    __tablename__ = "jobs"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    scene_id: str = Column(String, ForeignKey("scenes.id"), nullable=False)
    status: str = Column(String, nullable=False, default="pending")
    agents_json: str = Column(String, nullable=True)
    result_json: str = Column(String, nullable=True)
    created_at: datetime = Column(DateTime, default=datetime.utcnow)
    updated_at: datetime = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self) -> str:
        return f"<Job id={self.id!r} scene_id={self.scene_id!r} status={self.status!r}>"