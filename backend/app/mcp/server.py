"""Run:  python -m app.mcp.server   (from the backend/ directory)"""
from mcp.server.fastmcp import FastMCP
from ..database import init_db
from . import tools

mcp = FastMCP("nexus-ai")
for fn in (tools.search_memory, tools.log_memory, tools.report_outcome, tools.capture_session, tools.create_handoff):
    mcp.tool()(fn)

if __name__ == "__main__":
    init_db()
    mcp.run()  # stdio transport
