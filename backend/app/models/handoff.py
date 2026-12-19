from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from ..database import Base


class Handoff(Base):
    __tablename__ = "handoffs"
    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    from_agent = Column(String, nullable=False)
    to_agent = Column(String, nullable=False)
    task = Column(String, default="")
    brief = Column(Text, default="")
    dead_ends = Column(Integer, default=0)
    fixes = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
