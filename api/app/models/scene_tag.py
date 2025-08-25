"""Scene tag association model.

This table stores many‑to‑many associations between scenes and arbitrary
string tags. Tags can be used to categorize scenes by story arcs,
locations, characters, or any custom label. A scene may have multiple
tags, and a tag may be applied to multiple scenes. The composite primary
key on (scene_id, tag) enforces uniqueness.
"""

from sqlalchemy import Column, String, ForeignKey, PrimaryKeyConstraint

from ..db import Base


class SceneTag(Base):
    """Link table between scenes and tags."""

    __tablename__ = "scene_tags"

    scene_id: str = Column(String, ForeignKey("scenes.id", ondelete="CASCADE"), nullable=False)
    tag: str = Column(String, nullable=False)
    __table_args__ = (PrimaryKeyConstraint("scene_id", "tag"),)

    def __repr__(self) -> str:
        return f"<SceneTag scene_id={self.scene_id!r} tag={self.tag!r}>"
