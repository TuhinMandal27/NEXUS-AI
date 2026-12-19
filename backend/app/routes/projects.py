from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.project import Project
from ..services.memory_engine import project_stats
from .auth import current_user

router = APIRouter(prefix="/api/projects", tags=["projects"], dependencies=[Depends(current_user)])
PALETTE = ["#8b6cff", "#22d3ee", "#fb923c", "#34d399", "#f472b6"]


class ProjectIn(BaseModel):
    name: str
    description: str = ""


@router.get("")
def list_projects(db: Session = Depends(get_db)):
    return [project_stats(db, p) for p in db.query(Project).order_by(Project.id)]


@router.post("")
def create_project(body: ProjectIn, db: Session = Depends(get_db)):
    p = Project(name=body.name.strip(), description=body.description.strip() or "New project",
                color=PALETTE[db.query(Project).count() % len(PALETTE)])
    db.add(p)
    db.commit()
    return project_stats(db, p)


@router.get("/{pid}")
def get_project(pid: int, db: Session = Depends(get_db)):
    p = db.get(Project, pid)
    if not p:
        raise HTTPException(404, "Project not found")
    return project_stats(db, p)
