from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.handoff import Handoff
from ..models.memory import Memory
from ..models.project import Project
from ..services.memory_engine import AGENTS, status, confidence, age_days
from .auth import current_user

router = APIRouter(prefix="/api/analytics", tags=["analytics"], dependencies=[Depends(current_user)])


@router.get("/overview")
def overview(db: Session = Depends(get_db)):
    ms = db.query(Memory).all()
    ok, bad = sum(m.ok for m in ms), sum(m.bad for m in ms)
    statuses = Counter(status(m) for m in ms)
    tags = Counter(t for m in ms for t in (m.tags or []))
    weekly = [sum(1 for m in ms if w * 7 <= age_days(m) < (w + 1) * 7) for w in range(7, -1, -1)]
    edges = [{"source": a.id, "target": b.id, "weight": len(set(a.tags or []) & set(b.tags or []))}
             for i, a in enumerate(ms) for b in ms[i + 1:] if set(a.tags or []) & set(b.tags or [])]
    return {
        "memories": len(ms), "projects": db.query(Project).count(), "handoffs": db.query(Handoff).count(),
        "dead_ends": statuses["failed"], "success_rate": round(100 * ok / (ok + bad)) if ok + bad else 0,
        "avg_confidence": round(sum(confidence(m) for m in ms) / len(ms)) if ms else 0,
        "hours_saved": round(ok * 0.75),
        "status": {k: statuses[k] for k in ("verified", "unverified", "outdated", "failed")},
        "by_agent": {a: sum(1 for m in ms if m.agent == a) for a in AGENTS},
        "weekly": weekly, "top_tags": tags.most_common(6),
        "graph": {"nodes": [{"id": m.id, "title": m.title, "status": status(m), "confidence": confidence(m),
                             "agent": m.agent, "type": m.type} for m in ms], "edges": edges},
    }
