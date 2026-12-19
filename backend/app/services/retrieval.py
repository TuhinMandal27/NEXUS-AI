from sqlalchemy.orm import Session
from ..models.memory import Memory
from .embedding import embed, cosine, tokens
from .memory_engine import serialize, status, confidence


def search(db: Session, query: str, project_id: int | None = None, limit: int = 8) -> dict:
    qvec, qtok = embed(query), set(tokens(query))
    q = db.query(Memory)
    if project_id:
        q = q.filter(Memory.project_id == project_id)
    scored = []
    for m in q:
        words = set(tokens(f"{m.title} {m.problem} {m.solution} {' '.join(m.tags or [])}"))
        keyword = len(qtok & words) / max(1, len(qtok))
        tag_bonus = 0.2 * sum(1 for t in (m.tags or []) if t in qtok)
        score = 0.55 * cosine(qvec, m.embedding) + 0.45 * keyword + tag_bonus
        if score >= 0.12:
            scored.append((score, m))
    scored.sort(key=lambda x: (x[0], confidence(x[1])), reverse=True)
    hits = [m for _, m in scored][:limit]
    dead = [serialize(m) for m in hits if status(m) == "failed"]
    solutions = sorted((serialize(m) for m in hits if status(m) != "failed"),
                       key=lambda s: s["confidence"], reverse=True)
    return {"query": query, "solutions": solutions, "dead_ends": dead}
