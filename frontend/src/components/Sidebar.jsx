import { NavLink } from "react-router-dom";

const ICONS = {
  "/": "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  "/projects": "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  "/memories": "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  "/agents": "M4 8h16v12H4zM12 4v4M9 14h.01M15 14h.01",
  "/handoffs": "M4 8h14l-3-3M20 16H6l3 3",
  "/analytics": "M4 20V10M10 20V4M16 20v-7M22 20H2",
};
const LINKS = [["/", "Dashboard"], ["/projects", "Projects"], ["/memories", "Memories"], ["/agents", "Agents"], ["/handoffs", "Handoffs"], ["/analytics", "Analytics"]];

export default function Sidebar() {
  return (
    <aside className="side">
      <div className="logo">
        <svg width="30" height="30" viewBox="0 0 32 32"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b6cff" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs><path d="M16 2 28 9v14L16 30 4 23V9z" fill="none" stroke="url(#lg)" strokeWidth="2.4" /><circle cx="16" cy="16" r="4.2" fill="url(#lg)" /></svg>
        NEXUS AI
      </div>
      <nav>
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === "/"} className="nb">
            <svg viewBox="0 0 24 24"><path d={ICONS[to]} /></svg>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="health"><b>MCP server</b><p className="hint" style={{ margin: "6px 0 0" }}>Agents connect with <code>python -m app.mcp.server</code></p></div>
    </aside>
  );
}
