import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from "lucide-react";
import type { Category, Shop } from "../models";

type Props = {
  categories: Category[];
  shops: Shop[];
  onAdd: (name: string, icon: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onToggle: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
};

export default function Services({ categories, shops, onAdd, onDelete, onRename, onToggle, onMove }: Props) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  // only approved shops count, because drivers see only those
  const stats = (id: string) => {
    const live = shops.filter((s) => s.status === "approved");
    let shopCount = 0;
    let items = 0;
    for (const s of live) {
      const g = s.groups.find((x) => x.categoryId === id);
      if (g && g.items.length > 0) {
        shopCount += 1;
        items += g.items.length;
      }
    }
    return { shopCount, items };
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), icon.trim());
    setName("");
    setIcon("");
  };

  const save = (id: string) => {
    if (draft.trim()) onRename(id, draft.trim());
    setEditingId(null);
  };

  const remove = (id: string, categoryName: string) => {
    if (window.confirm(`Delete "${categoryName}"? Categories used by services cannot be deleted.`)) {
      onDelete(id);
    }
  };

  return (
    <>
      <div className="page-head">
        <h2>Services</h2>
        <p>The main groups drivers browse (Tires, Cleaning...). Shops choose from this list and add their own items inside each one.</p>
      </div>

      <form className="card addform" onSubmit={add}>
        <input className="input" placeholder="New service name, e.g. Oil Change" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input icon-input" placeholder="Icon" maxLength={4} value={icon} onChange={(e) => setIcon(e.target.value)} />
        <button className="btn"><Plus size={18} /> Add service</button>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Order</th><th>Service</th><th>Shops</th><th>Items</th><th>Visible</th><th></th></tr>
          </thead>
          <tbody>
            {categories.map((c, index) => {
              const st = stats(c.id);
              return (
                <tr key={c.id} className={c.active ? "" : "dim"}>
                  <td>
                    <div className="arrows">
                      <button className="btn icon ghost" disabled={index === 0} onClick={() => onMove(c.id, -1)} aria-label="Move up"><ArrowUp size={16} /></button>
                      <button className="btn icon ghost" disabled={index === categories.length - 1} onClick={() => onMove(c.id, 1)} aria-label="Move down"><ArrowDown size={16} /></button>
                    </div>
                  </td>
                  <td>
                    <div className="cell">
                      <div className="sicon">{c.icon}</div>
                      {editingId === c.id ? (
                        <input className="input inline" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
                      ) : (
                        <strong>{c.name}</strong>
                      )}
                    </div>
                  </td>
                  <td>{st.shopCount}</td>
                  <td>{st.items}</td>
                  <td>
                    <div className="switch-row">
                      <button className={"switch" + (c.active ? " on" : "")} onClick={() => onToggle(c.id)} aria-label={c.active ? "Hide service" : "Show service"} />
                      <span className="muted">{c.active ? "Visible" : "Hidden"}</span>
                    </div>
                  </td>
                  <td>
                    <div className="actions">
                      {editingId === c.id ? (
                        <button className="btn small" onClick={() => save(c.id)}><Check size={16} /> Save</button>
                      ) : (
                        <button className="btn ghost small" onClick={() => { setEditingId(c.id); setDraft(c.name); }}><Pencil size={15} /> Rename</button>
                      )}
                      <button className="btn danger small" onClick={() => remove(c.id, c.name)} aria-label={`Delete ${c.name}`}>
                        <Trash2 size={15} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">Hidden categories and their services are omitted from the customer catalogue; restoring visibility makes them available again.</p>
    </>
  );
}