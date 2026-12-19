from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import init_db
from .routes import auth, projects, memories, agents, handoffs, analytics


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="NEXUS AI", description="Shared memory for every coding agent", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
for r in (auth, projects, memories, agents, handoffs, analytics):
    app.include_router(r.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "nexus-ai"}
