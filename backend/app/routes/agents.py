from datetime import timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.memory import Memory
from ..services.memory_engine import AGENTS, now
from .auth import current_user

router = APIRouter(prefix="/api/agents", tags=["agents"], dependencies=[Depends(current_user)])


@router.get("")
def list_agents(db: Session = Depends(get_db)):
    out = []
    for name, color in AGENTS.items():
        ms = db.query(Memory).filter(Memory.agent == name).all()
        ok, bad = sum(m.ok for m in ms), sum(m.bad for m in ms)
        last = max((m.updated_at or m.created_at for m in ms), default=None)
        out.append({"name": name, "color": color, "memories": len(ms),
                    "success_rate": round(100 * ok / (ok + bad)) if ok + bad else 0,
                    "active": bool(last and now() - last < timedelta(days=8)),
                    "last_active": last.isoformat() if last else None})
    return out
