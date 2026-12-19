import { AGENT_COLORS } from "../services/api";

const COLORS = { verified: "var(--ok)", failed: "var(--bad)", outdated: "var(--old)", unverified: "var(--mut)" };

function Gauge({ value, color }) {
  const r = 24, L = 2 * Math.PI * r;
  return (
    <div className="gauge" title={`Confidence ${value}%`}>
      <svg width="58" height="58">
        <circle cx="29" cy="29" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
        <circle cx="29" cy="29" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(L * value) / 100} ${L}`} />
      </svg>
      <span>{value}</span>
    </div>
  );
}

export default function MemoryCard({ m, project, onFeedback }) {
  const color = COLORS[m.status];
  const days = Math.round((Date.now() - new Date(m.updated_at + "Z")) / 864e5);
  return (
    <article className="mem" style={{ "--st": color }}>
      <Gauge value={m.confidence} color={color} />
      <div>
        <h3>{m.title}</h3>
        <div className="meta">
          <span className="pill">{m.status}</span>
          <span className="dot" style={{ background: AGENT_COLORS[m.agent] || "#888" }} />
          {m.agent}, {days < 1 ? "today" : `${days}d ago`}{project ? ` in ${project}` : ""}. {m.ok} confirmed, {m.bad} failed
        </div>
        <div className="sol">{m.solution}</div>
        <div className="tags">{m.tags.map((t) => <span key={t}>#{t}</span>)}</div>
        {onFeedback && (
          <div className="acts" style={{ marginTop: 10 }}>
            <button className="btn ghost sm" onClick={() => onFeedback(m.id, "ok")}>This worked</button>
            <button className="btn ghost sm" onClick={() => onFeedback(m.id, "bad")}>This failed</button>
          </div>
        )}
      </div>
    </article>
  );
}
