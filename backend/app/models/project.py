from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime
from ..database import Base


class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    description = Column(String, default="")
    color = Column(String, default="#8b6cff")
    created_at = Column(DateTime, default=datetime.utcnow)
