import { ArrowRight, BadgeCheck, Clock, Layers, Store, User, Users as UsersIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AppUser, Shop } from "../models";

type Props = {
  shops: Shop[];
  users: AppUser[];
  activeServiceCount: number;
  bookingCount: number;
  goToShops: () => void;
};

const initial = (s: string) => (s.trim()[0] ?? "?").toUpperCase();

export default function Dashboard({
  shops,
  users,
  activeServiceCount,
  bookingCount,
  goToShops,
}: Props) {
  const pending = shops.filter((s) => s.status === "pending");
  const stats: { label: string; value: number; Icon: LucideIcon; tone: string }[] = [
    { label: "Total users", value: users.length, Icon: UsersIcon, tone: "tone-blue" },
    { label: "Drivers", value: users.filter((u) => u.role === "customer").length, Icon: User, tone: "tone-blue" },
    { label: "Shop owners", value: users.filter((u) => u.role === "shop_owner").length, Icon: Store, tone: "tone-red" },
    { label: "Waiting for approval", value: pending.length, Icon: Clock, tone: "tone-amber" },
    { label: "Approved shops", value: shops.filter((s) => s.status === "approved").length, Icon: BadgeCheck, tone: "tone-green" },
    { label: "Active services", value: activeServiceCount, Icon: Layers, tone: "tone-red" },
    { label: "Bookings", value: bookingCount, Icon: Clock, tone: "tone-blue" },
  ];

  return (
    <>
      <div className="page-head">
        <h2>Dashboard</h2>
        <p>A live overview of Wheelix users, shops, services, and bookings.</p>
      </div>

      <div className="grid-stats">
        {stats.map(({ label, value, Icon, tone }) => (
          <div key={label} className="card">
            <div className="stat-top">
              <div className={"tile " + tone}><Icon size={22} /></div>
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <h3 className="section-title">Waiting for approval</h3>
      {pending.length === 0 && <div className="card empty">No shops are waiting. You are all caught up.</div>}
      {pending.map((s) => (
        <div key={s.id} className="card row-card">
          <div className="avatar">{initial(s.name)}</div>
          <div className="row-main">
            <strong>{s.name}</strong>
            <div className="muted">Owner: {s.ownerName} - registered {s.createdAt}</div>
          </div>
          <button className="btn small" onClick={goToShops}>Review <ArrowRight size={16} /></button>
        </div>
      ))}
    </>
  );
}