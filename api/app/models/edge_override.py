"""EdgeOverride model definition.

Allows fine‑grained control over the red‑team edge intensity. Overrides may
apply globally, to a character, or to a specific scene. The most specific
override (scene > character > global) takes precedence.
"""

import uuid
from sqlalchemy import Column, String, Integer, Enum
from ..db import Base


class EdgeOverride(Base):
    """SQLAlchemy model for edge intensity overrides."""

    __tablename__ = "edge_overrides"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    scope: str = Column(String, nullable=False)  # global | character | scene
    ref_id: str = Column(String, nullable=True)  # character or scene id
    value: int = Column(Integer, nullable=False)