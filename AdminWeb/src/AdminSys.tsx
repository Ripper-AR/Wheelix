import { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ScrollText,
  Store,
  Users as UsersIcon,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Audit from "./pages/Audit";
import Dashboard from "./pages/Dashboard";
import Services from "./pages/Services";
import Shops from "./pages/Shops";
import Users from "./pages/Users";
import {
  createCategory,
  deleteCategory,
  loadAdminData,
  reorderCategories,
  updateCategory,
  updateShopStatus,
  updateUserRole,
} from "./adminData";
import type { AdminData } from "./adminData";
import type { Role, ShopStatus } from "./models";

type Page = "dashboard" | "shops" | "services" | "users" | "audit";

const NAV: { key: Page; label: string; Icon: LucideIcon }[] = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { key: "shops", label: "Shops", Icon: Store },
  { key: "services", label: "Services", Icon: Wrench },
  { key: "users", label: "Users", Icon: UsersIcon },
  { key: "audit", label: "Audit log", Icon: ScrollText },
];

type Props = { email: string; onLogout: () => void };

export default function AdminSys({ email, onLogout }: Props) {
  const [page, setPage] = useState<Page>("dashboard");
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadAdminData()
      .then((loadedData) => {
        if (!active) return;
        setData(loadedData);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(() => {
    setLoading(true);
    void loadAdminData()
      .then((loadedData) => {
        setData(loadedData);
        setLoadError(null);
      })
      .catch((error: unknown) => setLoadError(errorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const runMutation = (operation: () => Promise<void>) => {
    setActionError(null);
    void operation()
      .then(reload)
      .catch((error: unknown) => setActionError(errorMessage(error)));
  };

  const setShopStatus = (id: string, status: ShopStatus) =>
    runMutation(() => updateShopStatus(id, status));

  const addCategory = (name: string, icon: string) => {
    if (!data) return;
    const sortOrder =
      data.categories.reduce(
        (maximum, category) => Math.max(maximum, category.sortOrder),
        0,
      ) + 10;
    runMutation(() => createCategory(name, icon, sortOrder));
  };

  const renameCategory = (id: string, name: string) =>
    runMutation(() => updateCategory(id, { name }));

  const removeCategory = (id: string) =>
    runMutation(() => deleteCategory(id));

  const toggleCategory = (id: string) => {
    const category = data?.categories.find((item) => item.id === id);
    if (!category) return;
    runMutation(() =>
      updateCategory(id, { is_visible: !category.active }),
    );
  };

  const moveCategory = (id: string, direction: -1 | 1) => {
    if (!data) return;
    const ordered = [...data.categories];
    const index = ordered.findIndex((category) => category.id === id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
    [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
    runMutation(() => reorderCategories(ordered.map((category) => category.id)));
  };

  const changeRole = (id: string, role: Role) =>
    runMutation(() => updateUserRole(id, role));

  if (loading && !data) {
    return (
      <div className="auth">
        <section className="auth-card" aria-live="polite">
          <h1>Loading admin data</h1>
          <p className="auth-sub">Connecting to the Wheelix database.</p>
        </section>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="auth">
        <section className="auth-card">
          <h1>Admin data unavailable</h1>
          <p className="auth-sub" role="alert">{loadError}</p>
          <button className="btn big" onClick={() => void reload()}>
            Try again
          </button>
          <button className="btn ghost big logout-retry" onClick={onLogout}>
            Sign out
          </button>
        </section>
      </div>
    );
  }

  const pending = data.shops.filter((shop) => shop.status === "pending").length;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}logo-light.png`} alt="" />
          <div>
            <strong>Wheelix</strong>
            <span>Admin panel</span>
          </div>
        </div>
        {NAV.map(({ key, label, Icon }) => (
          <button
            key={key}
            className={"nav" + (page === key ? " active" : "")}
            onClick={() => setPage(key)}
          >
            <Icon size={19} />
            <span>{label}</span>
            {key === "shops" && pending > 0 && (
              <span className="navbadge">{pending}</span>
            )}
          </button>
        ))}
        <div className="spacer" />
        <div className="usercard">
          <div className="avatar sm">{(email || "A")[0].toUpperCase()}</div>
          <div className="ucol">
            <strong>Administrator</strong>
            <span>{email}</span>
          </div>
          <button
            className="btn icon ghost"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="content">
        <div className="content-toolbar">
          <button
            className="btn ghost small"
            onClick={() => void reload()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
        {(loadError || actionError) && (
          <div className="error-banner" role="alert">
            <span>{actionError || loadError}</span>
            <button className="btn ghost small" onClick={() => void reload()}>
              Reload data
            </button>
          </div>
        )}
        {page === "dashboard" && (
          <Dashboard
            shops={data.shops}
            users={data.users}
            activeServiceCount={data.activeServiceCount}
            bookingCount={data.bookingCount}
            goToShops={() => setPage("shops")}
          />
        )}
        {page === "shops" && (
          <Shops
            shops={data.shops}
            categories={data.categories}
            onStatus={setShopStatus}
          />
        )}
        {page === "services" && (
          <Services
            categories={data.categories}
            shops={data.shops}
            onAdd={addCategory}
            onDelete={removeCategory}
            onRename={renameCategory}
            onToggle={toggleCategory}
            onMove={moveCategory}
          />
        )}
        {page === "users" && (
          <Users users={data.users} onRole={changeRole} />
        )}
        {page === "audit" && <Audit entries={data.audit} />}
      </main>
    </div>
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}
