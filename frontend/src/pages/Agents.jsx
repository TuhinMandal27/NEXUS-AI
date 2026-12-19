import { api, useApi } from "../services/api";
import AgentCard from "../components/AgentCard";
import Banner from "../components/Banner";

export default function Agents() {
  const { data, err } = useApi(() => api.agents());
  return (
    <>
      <h2>Agents on this workspace</h2>
      <p className="hint">Every agent below reads and writes the same memory, locally through the MCP server or over the REST API.</p>
      <Banner err={err} />
      <div className="agrid">{(data || []).map((a) => <AgentCard key={a.name} a={a} />)}</div>
    </>
  );
}
