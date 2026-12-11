import { useState } from "react";
import { Ban, Check, Layers, Mail, MapPin, Phone, RotateCcw, X } from "lucide-react";
import type { Category, Shop, ShopStatus } from "../mockData";

const TABS: ShopStatus[] = ["pending", "approved", "rejected", "suspended"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const initial = (s: string) => (s.trim()[0] ?? "?").toUpperCase();

type Props = { shops: Shop[]; categories: Category[]; onStatus: (id: string, status: ShopStatus) => void };

export default function Shops({ shops, categories, onStatus }: Props) {
  const [filter, setFilter] = useState<ShopStatus>("pending");
  const [openId, setOpenId] = useState<string | null>(null);

  const open = shops.find((s) => s.id === openId) ?? null;
  const list = shops.filter((s) => s.status === filter);
  const itemCount = (s: Shop) => s.groups.reduce((n, g) => n + g.items.length, 0);

  const act = (shop: Shop, status: ShopStatus) => {
    if ((status === "rejected" || status === "suspended") && !window.confirm(`Set "${shop.name}" to ${status}?`)) return;
    onStatus(shop.id, status);
    setOpenId(null);
  };

  return (
    <>
      <div className="page-head">
        <h2>Shops</h2>
        <p>Review new shops and manage the ones already on Wheelix. Drivers only see approved shops.</p>
      </div>

      <div className="seg">
        {TABS.map((t) => (
          <button key={t} className={filter === t ? "active" : ""} onClick={() => setFilter(t)}>
            {cap(t)} <span className="count">{shops.filter((s) => s.status === t).length}</span>
          </button>
        ))}
      </div>

      {list.length === 0 && <div className="card empty">No {filter} shops.</div>}
      <div className="grid-shops">
        {list.map((s) => (
          <div key={s.id} className="card shop-card">
            <div className="shop-top">
              <div className="avatar">{initial(s.name)}</div>
              <div className="row-main">
                <h3>{s.name}</h3>
                <span className={"badge " + s.status}>{s.status}</span>
              </div>
            </div>
            <div>
              <div className="meta"><Phone size={16} /> {s.ownerName} - {s.phone}</div>
              <div className="meta"><MapPin size={16} /> {s.branches.length} branch(es)</div>
              <div className="meta"><Layers size={16} /> {itemCount(s)} item(s) in {s.groups.length} service(s)</div>
            </div>
            <button className="btn ghost small" onClick={() => setOpenId(s.id)}>View details</button>
          </div>
        ))}
      </div>

      {open && (
        <div className="overlay" onClick={() => setOpenId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>{open.name}</h3>
                <span className={"badge " + open.status}>{open.status}</span>
              </div>
              <button className="btn icon ghost" onClick={() => setOpenId(null)} aria-label="Close"><X size={18} /></button>
            </div>

            <h4>Owner</h4>
            <div className="meta"><Phone size={16} /> {open.ownerName} - {open.phone}</div>
            <div className="meta"><Mail size={16} /> {open.ownerEmail}</div>

            <h4>Branches</h4>
            {open.branches.length === 0 && <p className="muted">No branches registered.</p>}
            {open.branches.map((b) => (
              <div key={b.id} className="meta"><MapPin size={16} /> {b.name}: {b.address}</div>
            ))}

            <h4>Services and items</h4>
            {open.groups.length === 0 && <p className="muted">No service items added yet.</p>}
            {open.groups.map((g) => {
              const cat = categories.find((c) => c.id === g.categoryId);
              return (
                <div key={g.categoryId} className="group">
                  <strong>{cat ? cat.icon + " " + cat.name : g.categoryId}</strong>
                  {g.items.map((i) => (
                    <div key={i.id} className="item">
                      <span>{i.title}</span>
                      <span className="muted">{i.price} EGP - {i.minutes} min</span>
                    </div>
                  ))}
                </div>
              );
            })}

            <div className="modal-actions">
              {(open.status === "pending" || open.status === "rejected") && (
                <button className="btn" onClick={() => act(open, "approved")}><Check size={17} /> Approve</button>
              )}
              {open.status === "pending" && (
                <button className="btn danger" onClick={() => act(open, "rejected")}><X size={17} /> Reject</button>
              )}
              {open.status === "approved" && (
                <button className="btn danger" onClick={() => act(open, "suspended")}><Ban size={17} /> Suspend</button>
              )}
              {open.status === "suspended" && (
                <button className="btn" onClick={() => act(open, "approved")}><RotateCcw size={17} /> Reinstate</button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}