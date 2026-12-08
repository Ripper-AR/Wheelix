import type { AuditEntry } from "../mockData";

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
        <p>Every action an admin takes is recorded here. Try approving a shop and come back.</p>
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