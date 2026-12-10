import type { AuditEntry } from "../models";

const tone = (action: string) => {
  const a = action.toLowerCase();
  if (a.includes("approved") || a.includes("added") || a.includes("shown")) return "approved";
  if (a.includes("rejected") || a.includes("suspended") || a.includes("hidden")) return "rejected";
  return "neutral";
};

export default function Audit({ entries }: { entries: AuditEntry[] }) {
  return (
    <>
      <div className="page-head">
        <h2>Audit log</h2>
        <p>Immutable records of shop moderation, category changes, and account role updates.</p>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th></tr></thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="muted">{e.when}</td>
                <td>{e.admin}</td>
                <td><span className={"badge " + tone(e.action)}>{e.action}</span></td>
                <td><strong>{e.target}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}