from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.memory import Memory
from ..services import dead_end_detector, memory_engine as eng, retrieval, summarizer
from .auth import current_user

router = APIRouter(prefix="/api/memories", tags=["memories"], dependencies=[Depends(current_user)])


class MemoryIn(BaseModel):
    title: str
    solution: str
    problem: str = ""
    agent: str = "Cursor"
    project_id: int | None = None
    type: str = "fix"
    tags: list[str] = []
    outcome: str = "new"  # ok | bad | new


class SearchIn(BaseModel):
    query: str
    project_id: int | None = None


class FeedbackIn(BaseModel):
    outcome: str  # ok | bad


class SessionIn(BaseModel):
    log: str
    agent: str = "Cursor"
    project_id: int | None = None
    tags: list[str] = []
    save: bool = False


@router.get("")
def list_memories(project_id: int | None = None, type: str | None = None, limit: int = 100,
                  db: Session = Depends(get_db)):
    q = db.query(Memory)
    if project_id:
        q = q.filter(Memory.project_id == project_id)
    if type:
        q = q.filter(Memory.type == type)
    return [eng.serialize(m) for m in q.order_by(Memory.updated_at.desc()).limit(limit)]


@router.post("")
def create(body: MemoryIn, db: Session = Depends(get_db)):
    if body.outcome not in ("ok", "bad", "new"):
        raise HTTPException(422, "outcome must be ok, bad or new")
    return eng.serialize(eng.create_memory(db, **body.model_dump()))


@router.post("/search")
def search(body: SearchIn, db: Session = Depends(get_db)):
    return retrieval.search(db, body.query, body.project_id)


@router.post("/capture-session")
def capture(body: SessionIn, db: Session = Depends(get_db)):
    d = dead_end_detector.detect(body.log)
    if not d["lines"]:
        raise HTTPException(422, "Empty session log")
    drafts = [dict(title="Failed: " + f.split(" - ")[0].split(",")[0][:60], problem=d["lines"][0], solution=f,
                   agent=body.agent, project_id=body.project_id, tags=body.tags, bad=2, ok=0) for f in d["fails"]]
    if d["wins"]:
        drafts.append(dict(title="Fix: " + (d["cause"][-1] if d["cause"] else d["wins"][0])[:60],
                           problem=d["lines"][0], solution=" ".join(d["cause"][-2:] + d["wins"]),
                           agent=body.agent, project_id=body.project_id, tags=body.tags, ok=1, bad=0))
    saved = [eng.serialize(eng.create_memory(db, **x)) for x in drafts] if body.save else []
    return {"summary": summarizer.summarize(body.agent, d), "failed_attempts": len(d["fails"]),
            "fixes": len(d["wins"]), "drafts": drafts, "saved": saved}


@router.post("/{mid}/feedback")
def feedback(mid: int, body: FeedbackIn, db: Session = Depends(get_db)):
    m = db.get(Memory, mid)
    if not m:
        raise HTTPException(404, "Memory not found")
    if body.outcome not in ("ok", "bad"):
        raise HTTPException(422, "outcome must be ok or bad")
    return eng.serialize(eng.apply_feedback(db, m, body.outcome))
