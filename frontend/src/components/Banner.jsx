export default function Banner({ err }) {
  if (!err) return null;
  return (
    <div className="dead" role="alert">
      <h3>Backend not reachable</h3>
      <p className="hint">Start the API with <code>uvicorn app.main:app --reload</code> in <code>backend/</code>. ({err.slice(0, 120)})</p>
    </div>
  );
}
