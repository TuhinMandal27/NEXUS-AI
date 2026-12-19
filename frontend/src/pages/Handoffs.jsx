import { useState } from "react";
import { api, useApi, AGENTS, AGENT_COLORS } from "../services/api";
import Banner from "../components/Banner";

export default function Handoffs() {
  const [tick, setTick] = useState(0);
  const [f, setF] = useState({ from_agent: AGENTS[0], to_agent: AGENTS[1], task: "", project_id: "", tags: "" });
  const [brief, setBrief] = useState("Your handoff brief appears here.");
  const projects = useApi(() => api.projects());
  const hist = useApi(() => api.handoffs(), [tick]);
  const pname = (id) => (projects.data || []).find((p) => p.id === id)?.name;

  const make = async () => {
    const h = await api.createHandoff({ ...f, project_id: f.project_id ? +f.project_id : null, tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean) });
    setBrief(h.brief); setTick((t) => t + 1);
  };
  const sel = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <h2>Handoffs</h2>
      <p className="hint">Switching tools mid-task? Generate a brief so the next agent starts with full context.</p>
      <Banner err={hist.err} />
      <div className="panel">
        <div className="row">
          <div><label htmlFor="hf">From</label><select id="hf" value={f.from_agent} onChange={sel("from_agent")}>{AGENTS.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div><label htmlFor="ht">To</label><select id="ht" value={f.to_agent} onChange={sel("to_agent")}>{AGENTS.map((a) => <option key={a}>{a}</option>)}</select></div>
        </div>
        <label htmlFor="hp">Project</label>
        <select id="hp" value={f.project_id} onChange={sel("project_id")}><option value="">All projects</option>{(projects.data || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <label htmlFor="hk">Current task</label><input id="hk" className="f" value={f.task} onChange={sel("task")} placeholder="Fix flaky DB connections in staging" />
        <label htmlFor="hg">Focus tags (optional)</label><input id="hg" className="f" value={f.tags} onChange={sel("tags")} placeholder="database" />
        <div className="acts" style={{ marginTop: 14 }}>
          <button className="btn" onClick={make}>Generate brief</button>
          <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(brief)}>Copy</button>
        </div>
      </div>
      <pre className="out">{brief}</pre>
      <h2 style={{ marginTop: 22 }}>Handoff history</h2>
      {(hist.data || []).map((h) => (
        <div key={h.id} className="hc">
          <div className="flow"><span className="av sm" style={{ background: AGENT_COLORS[h.from_agent] }}>{h.from_agent[0]}</span>→<span className="av sm" style={{ background: AGENT_COLORS[h.to_agent] }}>{h.to_agent[0]}</span></div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <b>{h.task || "Untitled task"}</b>
            <div className="hint">{h.from_agent} to {h.to_agent}{pname(h.project_id) ? ` in ${pname(h.project_id)}` : ""}. {h.dead_ends} dead ends, {h.fixes} fixes passed on</div>
          </div>
          <button className="btn ghost sm" onClick={() => { setBrief(h.brief); window.scrollTo({ top: 0, behavior: "smooth" }); }}>View brief</button>
        </div>
      ))}
    </>
  );
}
