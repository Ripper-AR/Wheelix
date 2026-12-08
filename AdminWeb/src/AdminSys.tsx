import { useState } from "react";
import { LayoutDashboard, LogOut, ScrollText, Store, Users as UsersIcon, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Shops from "./pages/Shops";
import Services from "./pages/Services";
import Users from "./pages/Users";
import Audit from "./pages/Audit";
import { initialAudit, initialCategories, initialShops, initialUsers } from "./mockData";
import type { Role, ShopStatus } from "./mockData";

type Page = "dashboard" | "shops" | "services" | "users" | "audit";

const NAV: { key: Page; label: string; Icon: LucideIcon }[] = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { key: "shops", label: "Shops", Icon: Store },
  { key: "services", label: "Services", Icon: Wrench },
  { key: "users", label: "Users", Icon: UsersIcon },
  { key: "audit", label: "Audit log", Icon: ScrollText },
];

export default function AdminSys({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [page, setPage] = useState<Page>("dashboard");
  const [categories, setCategories] = useState(initialCategories);
  const [shops, setShops] = useState(initialShops);
  const [users, setUsers] = useState(initialUsers);
  const [audit, setAudit] = useState(initialAudit);

  const log = (action: string, target: string) =>
    setAudit((list) => [{ id: Date.now(), when: new Date().toLocaleString(), admin: email, action, target }, ...list]);

  const setShopStatus = (id: string, status: ShopStatus) => {
    const shop = shops.find((s) => s.id === id);
    if (!shop) return;
    setShops((list) => list.map((s) => (s.id === id ? { ...s, status } : s)));
    log("Shop " + status, shop.name);
  };

  const addCategory = (name: string, icon: string) => {
    setCategories((list) => [...list, { id: "c" + Date.now(), name, icon: icon || "🔧", active: true }]);
    log("Service added", name);
  };

  const renameCategory = (id: string, name: string) => {
    setCategories((list) => list.map((c) => (c.id === id ? { ...c, name } : c)));
    log("Service renamed", name);
  };

  const toggleCategory = (id: string) => {
    const c = categories.find((x) => x.id === id);
    if (!c) return;
    setCategories((list) => list.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
    log(c.active ? "Service hidden" : "Service shown", c.name);
  };

  const moveCategory = (id: string, dir: -1 | 1) =>
    setCategories((list) => {
      const i = list.findIndex((c) => c.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const changeRole = (id: string, role: Role) => {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    setUsers((list) => list.map((x) => (x.id === id ? { ...x, role } : x)));
    log("Role changed to " + role, u.email);
  };

  const pending = shops.filter((s) => s.status === "pending").length;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <img src="/logo-light.png" alt="" />
          <div>
            <strong>Wheelix</strong>
            <span>Admin panel</span>
          </div>
        </div>
        {NAV.map(({ key, label, Icon }) => (
          <button key={key} className={"nav" + (page === key ? " active" : "")} onClick={() => setPage(key)}>
            <Icon size={19} />
            <span>{label}</span>
            {key === "shops" && pending > 0 && <span className="navbadge">{pending}</span>}
          </button>
        ))}
        <div className="spacer" />
        <div className="usercard">
          <div className="avatar sm">{(email || "A")[0].toUpperCase()}</div>
          <div className="ucol">
            <strong>Admin</strong>
            <span>{email}</span>
          </div>
          <button className="btn icon ghost" onClick={onLogout} aria-label="Sign out" title="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="content">
        {page === "dashboard" && <Dashboard shops={shops} users={users} categories={categories} goToShops={() => setPage("shops")} />}
        {page === "shops" && <Shops shops={shops} categories={categories} onStatus={setShopStatus} />}
        {page === "services" && (
          <Services categories={categories} shops={shops} onAdd={addCategory} onRename={renameCategory} onToggle={toggleCategory} onMove={moveCategory} />
        )}
        {page === "users" && <Users users={users} onRole={changeRole} />}
        {page === "audit" && <Audit entries={audit} />}
      </main>
    </div>
  );
}