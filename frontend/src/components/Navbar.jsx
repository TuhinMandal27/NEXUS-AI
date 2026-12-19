import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Navbar({ onTheme }) {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const submit = (e) => { e.preventDefault(); nav(q.trim() ? `/memories?q=${encodeURIComponent(q.trim())}` : "/memories"); };
  return (
    <header className="top">
      <form className="sbox" onSubmit={submit} role="search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        <input className="f" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask the shared brain, e.g. database timeout" aria-label="Search memory" />
      </form>
      <div className="live"><i />agents synced</div>
      <button className="ib" onClick={onTheme} aria-label="Toggle theme">◐</button>
      <button className="btn" onClick={() => nav("/memories?new=1")}>New memory</button>
    </header>
  );
}
