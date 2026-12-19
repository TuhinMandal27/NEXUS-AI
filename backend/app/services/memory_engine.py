import json
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path
from sqlalchemy.orm import Session
from ..models.memory import Memory
from ..models.project import Project
from ..models.handoff import Handoff
from .embedding import embed

DEMO = Path(__file__).resolve().parents[3] / "demo" / "sample_project.json"
AGENTS = {"Cursor": "#22d3ee", "Claude Code": "#fb923c", "GitHub Copilot": "#a78bfa",
          "Windsurf": "#34d399", "Codex CLI": "#f472b6"}


def now():
    return datetime.utcnow()


def age_days(m: Memory) -> float:
    return (now() - (m.updated_at or m.created_at)).total_seconds() / 86400


def status(m: Memory) -> str:
    if m.bad > m.ok:
        return "failed"
    if age_days(m) > 90:
        return "outdated"
    return "verified" if m.ok > 0 else "unverified"


def confidence(m: Memory) -> int:
    a = age_days(m)
    c = 45 + 16 * m.ok - 24 * m.bad - min(40, a * 0.25)
    if a > 90:
        c -= 15
    return max(3, min(99, round(c)))


def serialize(m: Memory) -> dict:
    return {"id": m.id, "project_id": m.project_id, "type": m.type, "title": m.title,
            "problem": m.problem, "solution": m.solution, "agent": m.agent, "tags": m.tags or [],
            "ok": m.ok, "bad": m.bad, "status": status(m), "confidence": confidence(m),
            "created_at": m.created_at.isoformat(), "updated_at": (m.updated_at or m.created_at).isoformat()}


def create_memory(db: Session, title, solution, agent="Cursor", project_id=None, type="fix",
                  problem="", tags=None, outcome="new", days_ago=0, ok=None, bad=None) -> Memory:
    tags = [t.strip().lower() for t in (tags or []) if t.strip()]
    when = now() - timedelta(days=days_ago)
    m = Memory(project_id=project_id, type=type, title=title, problem=problem, solution=solution,
               agent=agent, tags=tags,
               ok=ok if ok is not None else (1 if outcome == "ok" else 0),
               bad=bad if bad is not None else (1 if outcome == "bad" else 0),
               embedding=embed(f"{title} {problem} {solution} {' '.join(tags)}"),
               created_at=when, updated_at=when)
    db.add(m)
    db.commit()
    db.refresh(m)
    return m


def apply_feedback(db: Session, m: Memory, outcome: str) -> Memory:
    if outcome == "ok":
        m.ok += 1
        m.updated_at = now()  # a fresh confirmation resets the age decay
    else:
        m.bad += 1
    db.commit()
    db.refresh(m)
    return m


def project_stats(db: Session, p: Project) -> dict:
    ms = db.query(Memory).filter(Memory.project_id == p.id).all()
    avg = round(sum(confidence(m) for m in ms) / len(ms)) if ms else 0
    return {"id": p.id, "name": p.name, "description": p.description, "color": p.color,
            "memories": len(ms), "dead_ends": sum(status(m) == "failed" for m in ms),
            "confidence": avg, "agents": sorted({m.agent for m in ms})}


def build_brief(db: Session, from_agent, to_agent, task, project_id=None, tags=None):
    tags = {t.strip().lower() for t in (tags or []) if t.strip()}
    q = db.query(Memory)
    if project_id:
        q = q.filter(Memory.project_id == project_id)
    pool = [m for m in q if not tags or tags & set(m.tags or [])] or list(q)
    bad = [m for m in pool if status(m) == "failed"]
    good = sorted([m for m in pool if status(m) != "failed" and m.type == "fix"], key=confidence, reverse=True)
    dec = [m for m in pool if m.type == "decision"]

    def lines(ms):
        return "\n".join(f"- {m.title} ({confidence(m)}% confidence): {m.solution}" for m in ms) or "- none recorded"

    brief = (f"HANDOFF: {from_agent} -> {to_agent}\nTASK: {task or '(describe the task)'}\n\n"
             f"DO NOT TRY (known dead ends)\n{lines(bad)}\n\nKNOWN GOOD FIXES\n{lines(good)}\n\n"
             f"PROJECT DECISIONS TO RESPECT\n{lines(dec)}\n\n"
             f"Next step for {to_agent}: start from the best known fix above and log the outcome back to NEXUS.")
    return brief, len(bad), len(good)


def seed_demo(db: Session):
    if db.query(Project).count() or not DEMO.exists():
        return
    data = json.loads(DEMO.read_text())
    ids = {}
    for p in data["projects"]:
        row = Project(name=p["name"], description=p["description"], color=p["color"])
        db.add(row)
        db.commit()
        ids[p["key"]] = row.id
    for m in data["memories"]:
        create_memory(db, m["title"], m["solution"], m["agent"], ids.get(m["project"]), m["type"],
                      m["problem"], m["tags"], days_ago=m["days_ago"], ok=m["ok"], bad=m["bad"])
    for h in data.get("handoffs", []):
        brief, b, g = build_brief(db, h["from"], h["to"], h["task"], ids.get(h["project"]))
        db.add(Handoff(project_id=ids.get(h["project"]), from_agent=h["from"], to_agent=h["to"], task=h["task"],
                       brief=brief, dead_ends=b, fixes=g, created_at=now() - timedelta(days=h["days_ago"])))
    db.commit()
