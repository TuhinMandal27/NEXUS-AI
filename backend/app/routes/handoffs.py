from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.handoff import Handoff
from ..services.memory_engine import build_brief
from .auth import current_user

router = APIRouter(prefix="/api/handoffs", tags=["handoffs"], dependencies=[Depends(current_user)])


class HandoffIn(BaseModel):
    from_agent: str
    to_agent: str
    task: str = ""
    project_id: int | None = None
    tags: list[str] = []


def _ser(h: Handoff) -> dict:
    return {"id": h.id, "project_id": h.project_id, "from_agent": h.from_agent, "to_agent": h.to_agent,
            "task": h.task, "brief": h.brief, "dead_ends": h.dead_ends, "fixes": h.fixes,
            "created_at": h.created_at.isoformat()}


@router.get("")
def list_handoffs(db: Session = Depends(get_db)):
    return [_ser(h) for h in db.query(Handoff).order_by(Handoff.created_at.desc())]


@router.post("")
def create_handoff(body: HandoffIn, db: Session = Depends(get_db)):
    brief, bad, good = build_brief(db, body.from_agent, body.to_agent, body.task, body.project_id, body.tags)
    h = Handoff(project_id=body.project_id, from_agent=body.from_agent, to_agent=body.to_agent,
                task=body.task, brief=brief, dead_ends=bad, fixes=good)
    db.add(h)
    db.commit()
    db.refresh(h)
    return _ser(h)
