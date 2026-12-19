# NEXUS AI – The Brain Behind Every Coding Agent

A centralized memory system for development teams. A fix found by Cursor is instantly known to Claude Code,
Copilot and Windsurf. A fix that **failed** is remembered too, so no agent repeats it.

## Features
- **Shared memory across coding agents** (REST API + MCP server)
- **Automatic detection of failed fixes** from raw session logs
- **Confidence score per solution**: verified, unverified, outdated or failed
- **Semantic retrieval** (hashed embeddings + keyword + tag scoring, swappable for a real model)
- **Project decision history**
- **AI-generated session summaries** (rule-based by default, Claude-written if `ANTHROPIC_API_KEY` is set)
- **Cross-agent handoff briefs** with dead ends, best fixes and decisions
- **Searchable knowledge graph** and analytics dashboard

## Architecture
```
Agents (Cursor, Claude Code, ...) --MCP--> app/mcp  ┐
React dashboard --------------REST--------> app/routes ├-> services (memory_engine, retrieval,
                                                        │   embedding, dead_end_detector, summarizer)
                                                        └-> SQLite / Postgres via SQLAlchemy
```

## Run it
Backend (Python 3.10+):
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload          # http://localhost:8000/docs
```
The first start creates `nexus.db` and loads `demo/sample_project.json`.

Frontend (Node 18+):
```bash
cd frontend
npm install
npm run dev                            # http://localhost:5173 (proxies /api to :8000)
```

## Connect your coding agents (MCP)
Add to Claude Code, Cursor or Windsurf MCP settings:
```json
{
  "mcpServers": {
    "nexus-ai": {
      "command": "python",
      "args": ["-m", "app.mcp.server"],
      "cwd": "/absolute/path/to/NEXUS-AI/backend"
    }
  }
}
```
Tools: `search_memory`, `log_memory`, `report_outcome`, `capture_session`, `create_handoff`.
Tell your agent: *"Before debugging, call search_memory. After finishing, call log_memory."*

## API
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | JWT auth (set `REQUIRE_AUTH=1` to enforce) |
| GET/POST | `/api/projects` | List and create projects |
| GET/POST | `/api/memories` | Browse and create memories |
| POST | `/api/memories/search` | Ranked solutions + dead ends |
| POST | `/api/memories/capture-session` | Detect failures/fixes in a log |
| POST | `/api/memories/{id}/feedback` | Report `ok` or `bad`, updates confidence |
| GET | `/api/agents` | Per-agent stats |
| GET/POST | `/api/handoffs` | Handoff history and generation |
| GET | `/api/analytics/overview` | Stats, charts and graph data |

## Confidence score
`45 + 16 x confirmations - 24 x failures - age decay (max 40)`, minus 15 after 90 days. More failures than
confirmations marks a memory as a **dead end**; older than 90 days marks it **outdated**.

## 2-minute demo
1. Search "database timeout" and show the red **Do not try** box.
2. Memories, Capture session, Load sample, Analyze, Save.
3. Search again and show the new fix with a higher score.
4. Handoffs, generate a Cursor to Claude Code brief.
5. Analytics for the graph, then show an agent calling the MCP tools.
