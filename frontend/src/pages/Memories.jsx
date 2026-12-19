import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, useApi, AGENTS } from "../services/api";
import MemoryCard from "../components/MemoryCard";
import Banner from "../components/Banner";

const blank = { title: "", problem: "", solution: "", agent: AGENTS[0], type: "fix", outcome: "ok", tags: "" };
const SAMPLE = `Tried increasing the database connection timeout to 30s - didn't work, same error.
Tried restarting the Redis cache, no effect on the timeout.
Found that clients were never released in the cart service, leaking connections.
Added client.release() in a finally block and set pool max to 20.
Tests pass and the timeout is fixed in staging.`;

export default function Memories() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") || "";
  const project = sp.get("project") || "";
  const [filter, setFilter] = useState("all");
  const [panel, setPanel] = useState(sp.get("new") ? "new" : sp.get("session") ? "session" : null);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState({ ...blank, project_id: "" });
  const [sess, setSess] = useState({ log: "", agent: AGENTS[0], tags: "" });
  const [result, setResult] = useState(null);

  const projects = useApi(() => api.projects());
  const data = useApi(() => (q ? api.search({ query: q, project_id: project ? +project : null }) : api.memories({ project_id: project })), [q, project, tick]);
  const pname = (id) => (projects.data || []).find((p) => p.id === id)?.name;
  const refresh = () => setTick((t) => t + 1);
  const csv = (s) => s.split(",").map((t) => t.trim()).filter(Boolean);

  const searching = q && data.data && !Array.isArray(data.data);
  let list = searching ? data.data.solutions : data.data || [];
  const dead = searching ? data.data.dead_ends : [];
  if (!searching) {
    if (filter === "fix") list = list.filter((m) => m.type === "fix" && m.status !== "failed");
    if (filter === "failed") list = list.filter((m) => m.status === "failed");
    if (filter === "decision") list = list.filter((m) => m.type === "decision");
  }

  const save = async () => {
    if (!form.title.trim() || !form.solution.trim()) return;
    await api.createMemory({ ...form, project_id: form.project_id ? +form.project_id : null, tags: csv(form.tags) });
    setForm({ ...blank, project_id: form.project_id }); setPanel(null); refresh();
  };
  const analyze = async (save) => {
    const r = await api.captureSession({ ...sess, tags: csv(sess.tags), project_id: project ? +project : null, save });
    setResult(r); if (save) refresh();
  };

  return (
    <>
      <div className="ph">
        <h2>Memories{q && <span className="hint"> for “{q}”</span>}</h2>
        <div className="acts">
          <select className="auto" value={project} onChange={(e) => setSp(e.target.value ? { project: e.target.value } : {})} aria-label="Project">
            <option value="">All projects</option>
            {(projects.data || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="btn ghost sm" onClick={() => setPanel(panel === "session" ? null : "session")}>Capture session</button>
          <button className="btn sm" onClick={() => setPanel(panel === "new" ? null : "new")}>New memory</button>
        </div>
      </div>
      <Banner err={data.err} />

      {panel === "new" && (
        <div className="panel">
          <div className="row">
            <div><label htmlFor="t">Title</label><input id="t" className="f" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><label htmlFor="a">Agent</label><select id="a" value={form.agent} onChange={(e) => setForm({ ...form, agent: e.target.value })}>{AGENTS.map((a) => <option key={a}>{a}</option>)}</select></div>
          </div>
          <label htmlFor="p">Problem</label><textarea id="p" value={form.problem} onChange={(e) => setForm({ ...form, problem: e.target.value })} />
          <label htmlFor="s">Solution or what was tried</label><textarea id="s" value={form.solution} onChange={(e) => setForm({ ...form, solution: e.target.value })} />
          <div className="row">
            <div><label htmlFor="ty">Type</label><select id="ty" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="fix">Fix</option><option value="decision">Project decision</option></select></div>
            <div><label htmlFor="o">Outcome</label><select id="o" value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })}><option value="ok">It worked</option><option value="bad">It failed</option><option value="new">Not tested yet</option></select></div>
          </div>
          <div className="row">
            <div><label htmlFor="pr">Project</label><select id="pr" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}><option value="">None</option>{(projects.data || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <div><label htmlFor="tg">Tags (comma separated)</label><input id="tg" className="f" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="database, postgres" /></div>
          </div>
          <div className="acts" style={{ marginTop: 14 }}><button className="btn" onClick={save}>Save memory</button></div>
        </div>
      )}

      {panel === "session" && (
        <div className="panel">
          <p className="hint">Paste a raw agent log. NEXUS detects failed attempts and fixes, summarizes the session, and saves them for every agent.</p>
          <div className="row">
            <div><label htmlFor="sa">Agent</label><select id="sa" value={sess.agent} onChange={(e) => setSess({ ...sess, agent: e.target.value })}>{AGENTS.map((a) => <option key={a}>{a}</option>)}</select></div>
            <div><label htmlFor="st">Tags</label><input id="st" className="f" value={sess.tags} onChange={(e) => setSess({ ...sess, tags: e.target.value })} placeholder="database, timeout" /></div>
          </div>
          <label htmlFor="sl">Session log</label><textarea id="sl" style={{ minHeight: 140 }} value={sess.log} onChange={(e) => setSess({ ...sess, log: e.target.value })} />
          <div className="acts" style={{ marginTop: 12 }}>
            <button className="btn" onClick={() => analyze(false)}>Analyze</button>
            <button className="btn ghost" onClick={() => setSess({ ...sess, log: SAMPLE, tags: "database, timeout" })}>Load sample</button>
            {result && result.drafts.length > 0 && !result.saved.length && <button className="btn" onClick={() => analyze(true)}>Save {result.drafts.length} to memory</button>}
          </div>
          {result && <p style={{ marginTop: 12 }}><b>Summary:</b> {result.summary} <span className="hint">({result.failed_attempts} dead ends, {result.fixes} fixes{result.saved.length ? ", saved" : ""})</span></p>}
        </div>
      )}

      {!searching && (
        <div className="chips">
          {[["all", "All"], ["fix", "Fixes"], ["failed", "Dead ends"], ["decision", "Decisions"]].map(([k, l]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
      )}
      {dead.length > 0 && (
        <div className="dead"><h3>Do not try these</h3>{dead.map((m) => <p key={m.id} style={{ margin: "6px 0" }}><b>{m.title}</b><br /><span className="hint">{m.solution}</span></p>)}</div>
      )}
      {list.map((m) => <MemoryCard key={m.id} m={m} project={pname(m.project_id)} onFeedback={async (id, o) => { await api.feedback(id, o); refresh(); }} />)}
      {!data.loading && !list.length && !dead.length && <p className="hint">No memories found. Solve it, then log the result so the next agent finds it.</p>}
    </>
  );
}
