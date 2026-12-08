export type ShopStatus = "pending" | "approved" | "rejected" | "suspended";
export type Role = "customer" | "shop_owner" | "shop_staff" | "admin";

export type Category = { id: string; name: string; icon: string; active: boolean };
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
export type AppUser = { id: string; name: string; email: string; role: Role; joined: string };
export type AuditEntry = { id: number; when: string; admin: string; action: string; target: string };

export const initialCategories: Category[] = [
  { id: "tires", name: "Tires", icon: "🔘", active: true },
  { id: "cleaning", name: "Cleaning", icon: "🧼", active: true },
  { id: "glass", name: "Glass Repair", icon: "💎", active: true },
  { id: "painting", name: "Painting", icon: "🎨", active: true },
  { id: "electrical", name: "Electrical & Charging", icon: "⚡", active: true },
];

export const initialShops: Shop[] = [
  {
    id: "s1", name: "Speed Tires", ownerName: "Omar Khaled", ownerEmail: "omar@speedtires.com",
    phone: "0100 111 2233", status: "pending", createdAt: "2026-12-04",
    branches: [{ id: "b1", name: "Nasr City", address: "Abbas El Akkad St, Nasr City, Cairo" }],
    groups: [
      { categoryId: "tires", items: [
        { id: "i1", title: "Tire Fitting", price: 200, minutes: 40 },
        { id: "i2", title: "Wheel Balancing", price: 150, minutes: 30 },
      ] },
      { categoryId: "cleaning", items: [{ id: "i3", title: "Quick Wash", price: 150, minutes: 30 }] },
    ],
  },
  {
    id: "s2", name: "Auto Shine Pro", ownerName: "Mona Samir", ownerEmail: "mona@autoshine.com",
    phone: "0111 222 3344", status: "pending", createdAt: "2026-12-05",
    branches: [{ id: "b2", name: "Heliopolis", address: "Korba, Heliopolis, Cairo" }],
    groups: [
      { categoryId: "cleaning", items: [
        { id: "i4", title: "Exterior Deep Clean", price: 250, minutes: 60 },
        { id: "i5", title: "Quick Wash + Vacuum", price: 190, minutes: 45 },
      ] },
    ],
  },
  {
    id: "s3", name: "Pak De Station", ownerName: "Hassan Ali", ownerEmail: "hassan@pakde.com",
    phone: "0122 333 4455", status: "approved", createdAt: "2026-11-20",
    branches: [
      { id: "b3", name: "Nasr City", address: "Abbas El Akkad St, Nasr City, Cairo" },
      { id: "b4", name: "Maadi", address: "Road 9, Maadi, Cairo" },
    ],
    groups: [
      { categoryId: "cleaning", items: [
        { id: "i6", title: "Quick Wash", price: 150, minutes: 30 },
        { id: "i7", title: "Premium Wash + Wax", price: 320, minutes: 90 },
        { id: "i8", title: "Interior Detailing", price: 420, minutes: 120 },
      ] },
    ],
  },
  {
    id: "s4", name: "ClearView Glass", ownerName: "Sara Adel", ownerEmail: "sara@clearview.com",
    phone: "0155 444 5566", status: "approved", createdAt: "2026-11-25",
    branches: [{ id: "b5", name: "Dokki", address: "Tahrir St, Dokki, Giza" }],
    groups: [
      { categoryId: "glass", items: [
        { id: "i9", title: "Windscreen Repair", price: 450, minutes: 60 },
        { id: "i10", title: "Window Replacement", price: 900, minutes: 120 },
      ] },
    ],
  },
  {
    id: "s5", name: "Prime Tire Center", ownerName: "Karim Nabil", ownerEmail: "karim@primetire.com",
    phone: "0100 555 6677", status: "approved", createdAt: "2026-11-28",
    branches: [{ id: "b6", name: "Zamalek", address: "26th of July St, Zamalek, Cairo" }],
    groups: [
      { categoryId: "tires", items: [
        { id: "i11", title: "Tire Fitting", price: 200, minutes: 40 },
        { id: "i12", title: "Puncture Repair", price: 80, minutes: 20 },
      ] },
    ],
  },
  {
    id: "s6", name: "Quick Fix Garage", ownerName: "Tamer Fouad", ownerEmail: "tamer@quickfix.com",
    phone: "0128 666 7788", status: "rejected", createdAt: "2026-11-30",
    branches: [{ id: "b7", name: "6th of October", address: "Central Axis, 6th of October, Giza" }],
    groups: [{ categoryId: "painting", items: [{ id: "i13", title: "Spot Paint Repair", price: 1200, minutes: 180 }] }],
  },
];

export const initialUsers: AppUser[] = [
  { id: "u0", name: "Wheelix Admin", email: "admin@wheelix.com", role: "admin", joined: "2026-10-01" },
  { id: "u1", name: "Ahmed Mohamed", email: "ahmed@example.com", role: "customer", joined: "2026-11-02" },
  { id: "u2", name: "Test Last", email: "test@owl.com", role: "customer", joined: "2026-12-03" },
  { id: "u3", name: "Omar Khaled", email: "omar@speedtires.com", role: "shop_owner", joined: "2026-12-04" },
  { id: "u4", name: "Mona Samir", email: "mona@autoshine.com", role: "shop_owner", joined: "2026-12-05" },
];

export const initialAudit: AuditEntry[] = [
  { id: 1, when: "2026-11-28 10:12", admin: "admin@wheelix.com", action: "Shop approved", target: "Prime Tire Center" },
  { id: 2, when: "2026-11-30 16:40", admin: "admin@wheelix.com", action: "Shop rejected", target: "Quick Fix Garage" },
];