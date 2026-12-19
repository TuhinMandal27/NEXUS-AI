export default function StatsCard({ label, value, note }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <b>{value}</b>
      <em>{note}</em>
    </div>
  );
}
