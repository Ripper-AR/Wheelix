export type ShopStatus = "pending" | "approved" | "rejected" | "suspended";
export type Role = "customer" | "shop_owner" | "shop_employee" | "admin";

export type Category = {
  id: string;
  name: string;
  icon: string;
  active: boolean;
  sortOrder: number;
};
export type Item = { id: string; title: string; price: number; minutes: number };
export type Group = { categoryId: string; items: Item[] };
export type Branch = { id: string; name: string; address: string };
export type Shop = {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  status: ShopStatus;
  createdAt: string;
  branches: Branch[];
  groups: Group[];
};
export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  joined: string;
};
export type AuditEntry = {
  id: number | string;
  when: string;
  admin: string;
  action: string;
  target: string;
};
