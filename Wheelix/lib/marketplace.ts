import { supabase } from "./supabase";

export type CategoryRecord = {
  id: string;
  slug: string;
  name: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
};

export type BranchRecord = {
  id: string;
  shop_id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  capacity: number;
  is_active: boolean;
};

export type ServiceItemRecord = {
  id: string;
  shop_id: string;
  category_id: string;
  group_name: string | null;
  title: string;
  description: string | null;
  photo_url: string | null;
  duration_minutes: number;
  price: number;
  is_active: boolean;
};

export type ShopHourRecord = {
  id: string;
  shop_id: string;
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
};

export type ShopBreakRecord = {
  id: string;
  shop_id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
};

export type ShopPhotoRecord = {
  id: string;
  shop_id: string;
  url: string;
  sort_order: number;
};

export type ApprovedShop = {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  phone: string | null;
  rating_avg: number;
  rating_count: number;
  branches: BranchRecord[];
  services: ServiceItemRecord[];
  hours: ShopHourRecord[];
  breaks: ShopBreakRecord[];
  photos: ShopPhotoRecord[];
};

const FALLBACK_IMAGES = [
  require("../assets/home/1.jpg"),
  require("../assets/home/2.jpg"),
  require("../assets/home/3.jpg"),
  require("../assets/home/4.jpg"),
  require("../assets/home/5.jpg"),
  require("../assets/home/6.jpg"),
];

export function getShopImageSource(url: string | null | undefined, index = 0) {
  if (url && /^https?:\/\//i.test(url)) {
    return { uri: url };
  }
  return FALLBACK_IMAGES[Math.abs(index) % FALLBACK_IMAGES.length];
}

export async function fetchActiveCategories(): Promise<CategoryRecord[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, icon, sort_order, is_active")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return (data ?? []) as CategoryRecord[];
}

export async function fetchApprovedShops(categoryId?: string): Promise<ApprovedShop[]> {
  const [shopsRes, categoriesRes] = await Promise.all([
    supabase
      .from("shops")
      .select("id, name, description, logo_url, phone, rating_avg, rating_count")
      .eq("status", "approved")
      .order("rating_avg", { ascending: false }),
    fetchActiveCategories(),
  ]);

  if (shopsRes.error) throw shopsRes.error;
  const shopRows = shopsRes.data ?? [];
  if (shopRows.length === 0) return [];

  const activeCategoryIds = new Set(categoriesRes.map((c) => c.id));
  const shopIds = shopRows.map((s) => s.id as string);

  const [branchesRes, servicesRes, photosRes] = await Promise.all([
    supabase
      .from("branches")
      .select("id, shop_id, name, address, latitude, longitude, capacity, is_active")
      .in("shop_id", shopIds)
      .eq("is_active", true),
    supabase
      .from("services")
      .select("id, shop_id, category_id, group_name, title, description, photo_url, duration_minutes, price, is_active")
      .in("shop_id", shopIds)
      .eq("is_active", true),
    supabase
      .from("shop_photos")
      .select("id, shop_id, url, sort_order")
      .in("shop_id", shopIds)
      .order("sort_order", { ascending: true }),
  ]);

  if (branchesRes.error) throw branchesRes.error;
  if (servicesRes.error) throw servicesRes.error;
  if (photosRes.error) throw photosRes.error;

  const branchesByShop = new Map<string, BranchRecord[]>();
  for (const b of (branchesRes.data ?? []) as BranchRecord[]) {
    const list = branchesByShop.get(b.shop_id) ?? [];
    list.push({
      ...b,
      latitude: b.latitude !== null ? Number(b.latitude) : null,
      longitude: b.longitude !== null ? Number(b.longitude) : null,
    });
    branchesByShop.set(b.shop_id, list);
  }

  const servicesByShop = new Map<string, ServiceItemRecord[]>();
  for (const sv of (servicesRes.data ?? []) as ServiceItemRecord[]) {
    if (!activeCategoryIds.has(sv.category_id)) continue;
    const list = servicesByShop.get(sv.shop_id) ?? [];
    list.push({ ...sv, price: Number(sv.price) });
    servicesByShop.set(sv.shop_id, list);
  }

  const photosByShop = new Map<string, ShopPhotoRecord[]>();
  for (const ph of (photosRes.data ?? []) as ShopPhotoRecord[]) {
    const list = photosByShop.get(ph.shop_id) ?? [];
    list.push(ph);
    photosByShop.set(ph.shop_id, list);
  }

  const result: ApprovedShop[] = [];
  for (const row of shopRows) {
    const id = row.id as string;
    const shopServices = servicesByShop.get(id) ?? [];
    // Rule: a shop appears under a service/category only when it has at least one active item in it
    const matchingServices = categoryId
      ? shopServices.filter((sv) => sv.category_id === categoryId)
      : shopServices;

    if (matchingServices.length === 0) continue;

    result.push({
      id,
      name: row.name as string,
      description: (row.description as string | null) ?? null,
      logo_url: (row.logo_url as string | null) ?? null,
      phone: (row.phone as string | null) ?? null,
      rating_avg: Number(row.rating_avg ?? 0),
      rating_count: Number(row.rating_count ?? 0),
      branches: branchesByShop.get(id) ?? [],
      services: shopServices,
      hours: [],
      breaks: [],
      photos: photosByShop.get(id) ?? [],
    });
  }

  return result;
}

export async function fetchApprovedShopDetails(shopId?: string): Promise<ApprovedShop | null> {
  if (!shopId) {
    const all = await fetchApprovedShops();
    if (all.length === 0) return null;
    shopId = all[0].id;
  }

  const [shopRes, categories, branchesRes, servicesRes, hoursRes, breaksRes, photosRes] = await Promise.all([
    supabase
      .from("shops")
      .select("id, name, description, logo_url, phone, rating_avg, rating_count")
      .eq("id", shopId)
      .eq("status", "approved")
      .maybeSingle(),
    fetchActiveCategories(),
    supabase
      .from("branches")
      .select("id, shop_id, name, address, latitude, longitude, capacity, is_active")
      .eq("shop_id", shopId)
      .eq("is_active", true),
    supabase
      .from("services")
      .select("id, shop_id, category_id, group_name, title, description, photo_url, duration_minutes, price, is_active")
      .eq("shop_id", shopId)
      .eq("is_active", true),
    supabase
      .from("shop_hours")
      .select("id, shop_id, day_of_week, open_time, close_time, is_closed")
      .eq("shop_id", shopId)
      .order("day_of_week", { ascending: true }),
    supabase
      .from("shop_breaks")
      .select("id, shop_id, title, description, start_time, end_time")
      .eq("shop_id", shopId),
    supabase
      .from("shop_photos")
      .select("id, shop_id, url, sort_order")
      .eq("shop_id", shopId)
      .order("sort_order", { ascending: true }),
  ]);

  if (shopRes.error) throw shopRes.error;
  if (!shopRes.data) return null;

  const activeCategoryIds = new Set(categories.map((c) => c.id));
  const activeServices = ((servicesRes.data ?? []) as ServiceItemRecord[])
    .filter((sv) => activeCategoryIds.has(sv.category_id))
    .map((sv) => ({ ...sv, price: Number(sv.price) }));

  return {
    id: shopRes.data.id as string,
    name: shopRes.data.name as string,
    description: (shopRes.data.description as string | null) ?? null,
    logo_url: (shopRes.data.logo_url as string | null) ?? null,
    phone: (shopRes.data.phone as string | null) ?? null,
    rating_avg: Number(shopRes.data.rating_avg ?? 0),
    rating_count: Number(shopRes.data.rating_count ?? 0),
    branches: ((branchesRes.data ?? []) as BranchRecord[]).map((b) => ({
      ...b,
      latitude: b.latitude !== null ? Number(b.latitude) : null,
      longitude: b.longitude !== null ? Number(b.longitude) : null,
    })),
    services: activeServices,
    hours: (hoursRes.data ?? []) as ShopHourRecord[],
    breaks: (breaksRes.data ?? []) as ShopBreakRecord[],
    photos: (photosRes.data ?? []) as ShopPhotoRecord[],
  };
}
