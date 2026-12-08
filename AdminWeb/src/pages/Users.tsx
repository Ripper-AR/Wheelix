import { useState } from "react";
import { Search } from "lucide-react";
import type { AppUser, Role } from "../mockData";

const ROLES: Role[] = ["customer", "shop_owner", "shop_staff", "admin"];
const initial = (s: string) => (s.trim()[0] ?? "?").toUpperCase();

type Props = { users: AppUser[]; onRole: (id: string, role: Role) => void };

export default function Users({ users, onRole }: Props) {
  const [q, setQ] = useState("");
  const rows = users.filter((u) => (u.name + " " + u.email).toLowerCase().includes(q.toLowerCase()));

  const change = (u: AppUser, role: Role) => {
    if (window.confirm(`Change ${u.email} from ${u.role} to ${role}?`)) onRole(u.id, role);
  };

  return (
    <>
      <div className="page-head">
        <h2>Users</h2>
        <p>Drivers, shop owners and staff. Change what each person is allowed to do by changing their role.</p>
      </div>

      <div className="search">
        <Search size={18} />
        <input className="input" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>User</th><th>Role</th><th>Joined</th></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="cell">
                    <div className="avatar sm">{initial(u.name)}</div>
                    <div>
                      <strong>{u.name}</strong>
                      <small>{u.email}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <select className="input inline" value={u.role} disabled={u.role === "admin"} onChange={(e) => change(u, e.target.value as Role)}>
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>
                <td className="muted">{u.joined}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">Admin accounts are changed only in the database, never from this page.</p>
    </>
  );
}