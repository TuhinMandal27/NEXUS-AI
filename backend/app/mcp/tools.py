"""Tool implementations exposed over MCP. Any MCP-capable agent (Claude Code, Cursor, Windsurf...)
calls these to read from and write to the shared NEXUS memory."""
from ..database import SessionLocal
from ..models.project import Project
from ..services import dead_end_detector, memory_engine as eng, retrieval, summarizer
from ..models.memory import Memory
from ..models.handoff import Handoff


def _pid(db, name):
    if not name:
        return None
    p = db.query(Project).filter(Project.name.ilike(name)).first()
    return p.id if p else None


def search_memory(query: str, project: str = "") -> dict:
    """Search shared memory BEFORE debugging. Returns best known solutions and dead ends NOT to retry."""
    with SessionLocal() as db:
        return retrieval.search(db, query, _pid(db, project))


def log_memory(title: str, solution: str, agent: str, outcome: str = "new", problem: str = "",
               tags: list[str] | None = None, project: str = "", type: str = "fix") -> dict:
    """Save a fix, failed attempt (outcome='bad') or project decision (type='decision') for every agent."""
    with SessionLocal() as db:
        return eng.serialize(eng.create_memory(db, title, solution, agent, _pid(db, project), type,
                                               problem, tags, outcome))


def report_outcome(memory_id: int, worked: bool) -> dict:
    """Tell NEXUS whether a recalled solution worked. Updates its confidence score."""
    with SessionLocal() as db:
        m = db.get(Memory, memory_id)
        return eng.serialize(eng.apply_feedback(db, m, "ok" if worked else "bad")) if m else {"error": "not found"}


def capture_session(log: str, agent: str, project: str = "", tags: list[str] | None = None) -> dict:
    """Paste a raw session log. Failed attempts and fixes are detected, summarised and saved."""
    d = dead_end_detector.detect(log)
    with SessionLocal() as db:
        pid, saved = _pid(db, project), []
        for f in d["fails"]:
            saved.append(eng.create_memory(db, "Failed: " + f.split(" - ")[0][:60], f, agent, pid,
                                           problem=d["lines"][0], tags=tags, bad=2, ok=0).id)
        if d["wins"]:
            saved.append(eng.create_memory(db, "Fix: " + (d["cause"][-1] if d["cause"] else d["wins"][0])[:60],
                                           " ".join(d["cause"][-2:] + d["wins"]), agent, pid,
                                           problem=d["lines"][0], tags=tags, ok=1, bad=0).id)
        return {"summary": summarizer.summarize(agent, d), "saved_memory_ids": saved}


def create_handoff(from_agent: str, to_agent: str, task: str, project: str = "") -> str:
    """Generate and store a handoff brief so the next agent starts with full context."""
    with SessionLocal() as db:
        pid = _pid(db, project)
        brief, bad, good = eng.build_brief(db, from_agent, to_agent, task, pid)
        db.add(Handoff(project_id=pid, from_agent=from_agent, to_agent=to_agent, task=task,
                       brief=brief, dead_ends=bad, fixes=good))
        db.commit()
        return brief
