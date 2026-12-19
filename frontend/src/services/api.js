import { useEffect, useState } from "react";

const BASE = import.meta.env.VITE_API_URL || "";
export const AGENTS = ["Cursor", "Claude Code", "GitHub Copilot", "Windsurf", "Codex CLI"];
export const AGENT_COLORS = { Cursor: "#22d3ee", "Claude Code": "#fb923c", "GitHub Copilot": "#a78bfa", Windsurf: "#34d399", "Codex CLI": "#f472b6" };

async function req(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("nexus_token");
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error((await res.text()) || `Request failed (${res.status})`);
  return res.json();
}

const qs = (o = {}) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== "" && v != null)).toString();

export const api = {
  login: (b) => req("/auth/login", { method: "POST", body: b }),
  register: (b) => req("/auth/register", { method: "POST", body: b }),
  projects: () => req("/projects"),
  createProject: (b) => req("/projects", { method: "POST", body: b }),
  memories: (p) => req(`/memories?${qs(p)}`),
  createMemory: (b) => req("/memories", { method: "POST", body: b }),
  search: (b) => req("/memories/search", { method: "POST", body: b }),
  feedback: (id, outcome) => req(`/memories/${id}/feedback`, { method: "POST", body: { outcome } }),
  captureSession: (b) => req("/memories/capture-session", { method: "POST", body: b }),
  agents: () => req("/agents"),
  handoffs: () => req("/handoffs"),
  createHandoff: (b) => req("/handoffs", { method: "POST", body: b }),
  analytics: () => req("/analytics/overview"),
};

/** Tiny data hook: { data, err, loading }. Re-runs when deps change. */
export function useApi(fn, deps = []) {
  const [s, set] = useState({ data: null, err: null, loading: true });
  useEffect(() => {
    let live = true;
    set((x) => ({ ...x, loading: true }));
    fn().then((data) => live && set({ data, err: null, loading: false }))
        .catch((e) => live && set({ data: null, err: e.message, loading: false }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return s;
}
