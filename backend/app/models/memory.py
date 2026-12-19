from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from ..database import Base


class Memory(Base):
    __tablename__ = "memories"
    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True, index=True)
    type = Column(String, default="fix")  # fix | decision
    title = Column(String, nullable=False)
    problem = Column(Text, default="")
    solution = Column(Text, nullable=False)
    agent = Column(String, default="Cursor", index=True)
    tags = Column(JSON, default=list)
    ok = Column(Integer, default=0)   # confirmations
    bad = Column(Integer, default=0)  # failures
    embedding = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)
