import { Link } from "react-router-dom";
import { api, useApi } from "../services/api";
import StatsCard from "../components/StatsCard";
import AgentCard from "../components/AgentCard";
import MemoryCard from "../components/MemoryCard";
import Banner from "../components/Banner";

export default function Dashboard() {
  const a = useApi(() => api.analytics());
  const ag = useApi(() => api.agents());
  const mem = useApi(() => api.memories({ limit: 4 }));
  const o = a.data;
  return (
    <>
      <div className="hero">
        <div className="tx">
          <h1>One memory for <span className="grad">every coding agent</span></h1>
          <p>A fix found by Cursor is instantly known to Claude Code, Copilot and your whole team. Dead ends are remembered too, so nobody repeats them.</p>
          <div className="acts"><Link className="btn" to="/memories">Search memory</Link><Link className="btn ghost" to="/memories?session=1">Capture a session</Link></div>
        </div>
      </div>
      <Banner err={a.err} />
      {o && (
        <div className="stats">
          <StatsCard label="Memories" value={o.memories} note="shared by all agents" />
          <StatsCard label="Dead ends flagged" value={o.dead_ends} note="retries prevented" />
          <StatsCard label="Avg confidence" value={`${o.avg_confidence}%`} note="across all memories" />
          <StatsCard label="Hours saved" value={o.hours_saved} note="estimated from reuse" />
        </div>
      )}
      <div className="cols">
        <div><h2>Agents</h2><div className="agrid">{(ag.data || []).slice(0, 4).map((x) => <AgentCard key={x.name} a={x} />)}</div></div>
        <div>
          <h2>Live activity</h2>
          <div className="panel feed">
            {(mem.data || []).map((m) => (
              <div key={m.id}><b>{m.agent}</b> {m.status === "failed" ? "hit a dead end:" : m.type === "decision" ? "decided:" : "logged a fix:"} {m.title}</div>
            ))}
          </div>
        </div>
      </div>
      <h2>Recent memories</h2>
      {(mem.data || []).slice(0, 2).map((m) => <MemoryCard key={m.id} m={m} />)}
    </>
  );
}
