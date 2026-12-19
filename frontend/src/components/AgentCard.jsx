export default function AgentCard({ a }) {
  return (
    <div className="agent">
      <div className="av" style={{ background: a.color }}>{a.name[0]}</div>
      <div>
        <h3>{a.name}</h3>
        <div className="m"><span className="dot" style={{ background: a.active ? "var(--ok)" : "var(--mut)" }} />{a.active ? "Active" : "Idle"}, {a.memories} memories</div>
        <div className="m">{a.success_rate}% fix success rate</div>
      </div>
    </div>
  );
}
