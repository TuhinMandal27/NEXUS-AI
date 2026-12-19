import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, useApi, AGENT_COLORS } from "../services/api";
import Banner from "../components/Banner";

export default function Projects() {
  const [tick, setTick] = useState(0);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", description: "" });
  const { data, err } = useApi(() => api.projects(), [tick]);
  const nav = useNavigate();
  const create = async () => {
    if (!f.name.trim()) return;
    await api.createProject(f);
    setF({ name: "", description: "" }); setOpen(false); setTick((t) => t + 1);
  };
  return (
    <>
      <div className="ph"><h2>Projects</h2><button className="btn" onClick={() => setOpen(!open)}>New project</button></div>
      <Banner err={err} />
      {open && (
        <div className="panel">
          <div className="row">
            <div><label htmlFor="pn">Project name</label><input id="pn" className="f" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><label htmlFor="pd">Description</label><input id="pd" className="f" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          </div>
          <div className="acts" style={{ marginTop: 12 }}><button className="btn" onClick={create}>Create project</button></div>
        </div>
      )}
      <div className="agrid">
        {(data || []).map((p) => (
          <div key={p.id} className="proj" style={{ "--pc": p.color }} role="button" tabIndex={0} onClick={() => nav(`/memories?project=${p.id}`)} onKeyDown={(e) => e.key === "Enter" && nav(`/memories?project=${p.id}`)}>
            <h3>{p.name}</h3>
            <p className="hint">{p.description}</p>
            <div className="pst"><div><b>{p.memories}</b><small>memories</small></div><div><b>{p.dead_ends}</b><small>dead ends</small></div><div><b>{p.confidence}%</b><small>confidence</small></div></div>
            <div className="bar"><i style={{ width: `${p.confidence}%` }} /></div>
            <div className="avs">{p.agents.map((a) => <span key={a} className="av sm" style={{ background: AGENT_COLORS[a] }} title={a}>{a[0]}</span>)}</div>
          </div>
        ))}
      </div>
    </>
  );
}
