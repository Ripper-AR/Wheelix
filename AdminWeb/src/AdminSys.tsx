import { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, LogOut, RefreshCw, ScrollText, Store, Users as UsersIcon, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Shops from "./pages/Shops";
import Services from "./pages/Services";
import Users from "./pages/Users";
import Audit from "./pages/Audit";
import { supabase } from "./supabase";
import type { AppUser, AuditEntry, Category, Role, Shop, ShopStatus } from "./mockData";

type Page = "dashboard" | "shops" | "services" | "users" | "audit";

const NAV: { key: Page; label: string; Icon: LucideIcon }[] = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { key: "shops", label: "Shops", Icon: Store },
  { key: "services", label: "Services", Icon: Wrench },
  { key: "users", label: "Users", Icon: UsersIcon },
  { key: "audit", label: "Audit log", Icon: ScrollText },
];

type CategoryRow = {
  id: string;
  name: string;
  icon: string | null;
  is_active: boolean;
};

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  joined: string;
};

type AuditRow = {
  id: number;
  when_at: string;
  admin: string;
  action: string;
  target: string;
};

export default function AdminSys({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [page, setPage] = useState<Page>("dashboard");
  const [categories, setCategories] = useState<Category[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, shopRes, userRes, auditRes] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name, icon, is_active, sort_order")
          .order("sort_order", { ascending: true }),
        supabase.rpc("admin_list_shops"),
        supabase.rpc("admin_list_users"),
        supabase.rpc("admin_list_audit_log"),
      ]);

      if (catRes.error) throw catRes.error;
      if (shopRes.error) throw shopRes.error;
      if (userRes.error) throw userRes.error;
      if (auditRes.error) throw auditRes.error;

      setCategories(
        ((catRes.data ?? []) as CategoryRow[]).map((c) => ({
          id: c.id,
          name: c.name,
          icon: c.icon ?? "🔧",
          active: c.is_active,
        }))
      );

      setShops(Array.isArray(shopRes.data) ? (shopRes.data as Shop[]) : []);

      setUsers(
        ((userRes.data ?? []) as UserRow[]).map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          joined: u.joined ? new Date(u.joined).toISOString().slice(0, 10) : "",
        }))
      );

      setAudit(
        ((auditRes.data ?? []) as AuditRow[]).map((a) => ({
          id: a.id,
          when: a.when_at ? new Date(a.when_at).toLocaleString() : "",
          admin: a.admin,
          action: a.action,
          target: a.target,
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load admin data from Supabase. Ensure Queries 10-12 have been executed."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const runAction = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const setShopStatus = (id: string, status: ShopStatus) => {
    void runAction(async () => {
      const { error: rpcError } = await supabase.rpc("admin_set_shop_status", {
        p_shop_id: id,
        p_status: status,
      });
      if (rpcError) throw rpcError;
    });
  };

  const addCategory = (name: string, icon: string) => {
    void runAction(async () => {
      const { error: rpcError } = await supabase.rpc("admin_save_category", {
        p_id: null,
        p_name: name,
        p_icon: icon || "🔧",
        p_is_active: true,
      });
      if (rpcError) throw rpcError;
    });
  };

  const renameCategory = (id: string, name: string) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return;
    void runAction(async () => {
      const { error: rpcError } = await supabase.rpc("admin_save_category", {
        p_id: id,
        p_name: name,
        p_icon: cat.icon,
        p_is_active: cat.active,
      });
      if (rpcError) throw rpcError;
    });
  };

  const toggleCategory = (id: string) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return;
    void runAction(async () => {
      const { error: rpcError } = await supabase.rpc("admin_save_category", {
        p_id: id,
        p_name: cat.name,
        p_icon: cat.icon,
        p_is_active: !cat.active,
      });
      if (rpcError) throw rpcError;
    });
  };

  const moveCategory = (id: string, dir: -1 | 1) => {
    const i = categories.findIndex((c) => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= categories.length) return;
    const next = [...categories];
    [next[i], next[j]] = [next[j], next[i]];
    setCategories(next);
    void runAction(async () => {
      const { error: rpcError } = await supabase.rpc("admin_set_category_order", {
        p_category_ids: next.map((c) => c.id),
      });
      if (rpcError) throw rpcError;
    });
  };

  const changeRole = (id: string, role: Role) => {
    void runAction(async () => {
      const { error: rpcError } = await supabase.rpc("admin_set_user_role", {
        p_user_id: id,
        p_role: role,
      });
      if (rpcError) throw rpcError;
    });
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
        <button className="btn ghost small" style={{ marginBottom: 10 }} onClick={() => void loadAll()} disabled={loading}>
          <RefreshCw size={15} /> {loading ? "Syncing..." : "Refresh data"}
        </button>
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
        {error && (
          <div className="card" style={{ borderColor: "rgba(248, 113, 113, 0.45)", marginBottom: 18 }}>
            <strong style={{ color: "var(--bad)" }}>Database sync error: </strong>
            <span className="muted">{error}</span>
          </div>
        )}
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
