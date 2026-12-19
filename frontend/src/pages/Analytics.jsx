import { api, useApi, AGENT_COLORS } from "../services/api";
import StatsCard from "../components/StatsCard";
import Banner from "../components/Banner";

const SC = { verified: "var(--ok)", failed: "var(--bad)", outdated: "var(--old)", unverified: "var(--mut)" };

function Bars({ items, total }) {
  return items.map(([label, v, c]) => (
    <div className="brow" key={label}>
      <span>{label}</span>
      <div className="bt"><i style={{ width: `${total ? (100 * v) / total : 0}%`, background: c }} /></div>
      <b>{v}</b>
    </div>
  ));
}

function Graph({ g }) {
  const W = 820, H = 520, n = g.nodes.length, R = 190;
  const pos = {};
  g.nodes.forEach((x, i) => { pos[x.id] = [W / 2 + R * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), H / 2 + R * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)]; });
  return (
    <div className="gbox"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Knowledge graph of memories">
      {g.edges.map((e) => <line key={`${e.source}-${e.target}`} x1={pos[e.source][0]} y1={pos[e.source][1]} x2={pos[e.target][0]} y2={pos[e.target][1]} stroke="var(--acc)" strokeOpacity=".4" strokeWidth={1 + e.weight} />)}
      {g.nodes.map((x) => {
        const [px, py] = pos[x.id], left = px < W / 2;
        return <g key={x.id}><circle cx={px} cy={py} r={9 + x.confidence / 11} fill={SC[x.status]} stroke={AGENT_COLORS[x.agent]} strokeWidth="3" />
          <text x={px + (left ? -20 : 20)} y={py + 4} textAnchor={left ? "end" : "start"} fontSize="12.5" fill="var(--ink)">{x.title.length > 26 ? x.title.slice(0, 24) + "…" : x.title}</text></g>;
      })}
    </svg></div>
  );
}

export default function Analytics() {
  const { data: o, err } = useApi(() => api.analytics());
  if (err) return <Banner err={err} />;
  if (!o) return <p className="hint">Loading…</p>;
  const maxW = Math.max(1, ...o.weekly), maxA = Math.max(1, ...Object.values(o.by_agent));
  return (
    <>
      <h2>Analytics</h2>
      <div className="stats">
        <StatsCard label="Fix success rate" value={`${o.success_rate}%`} note="across all agents" />
        <StatsCard label="Dead ends flagged" value={o.dead_ends} note="retries prevented" />
        <StatsCard label="Handoffs" value={o.handoffs} note="agent to agent" />
        <StatsCard label="Projects" value={o.projects} note="sharing one brain" />
      </div>
      <div className="cols">
        <div className="panel"><h3>Memory health</h3><Bars items={Object.entries(o.status).map(([k, v]) => [k, v, SC[k]])} total={o.memories} /></div>
        <div className="panel"><h3>Contributions by agent</h3><Bars items={Object.entries(o.by_agent).map(([k, v]) => [k, v, AGENT_COLORS[k]])} total={maxA} /></div>
      </div>
      <div className="cols">
        <div className="panel"><h3>New memories per week</h3>
          <div className="wk">{o.weekly.map((v, i) => <div className="wc" key={i}><b style={{ color: "var(--ink)" }}>{v}</b><i style={{ height: Math.round((90 * v) / maxW) + 3 }} /><span>{i === 7 ? "now" : `${7 - i}w`}</span></div>)}</div></div>
        <div className="panel"><h3>Top topics</h3><Bars items={o.top_tags.map(([t, v]) => [`#${t}`, v, "var(--acc)"])} total={o.top_tags[0]?.[1] || 1} /></div>
      </div>
      <h2>Knowledge graph</h2>
      <p className="hint">Memories connect when they share tags. Bigger nodes have higher confidence.</p>
      <Graph g={o.graph} />
    </>
  );
}
