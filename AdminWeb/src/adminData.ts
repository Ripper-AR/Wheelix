import { supabase } from "./supabase";
import type {
  AppUser,
  AuditEntry,
  Category,
  Role,
  Shop,
  ShopStatus,
} from "./models";

type RawProfile = {
  id: string;
  email: string | null;
  display_name: string | null;
  phone: string | null;
  role: Role;
  created_at: string;
};

type RawShop = {
  id: string;
  owner_id: string;
  business_name: string;
  status: ShopStatus;
  phone: string | null;
  created_at: string;
};

type RawBranch = { id: string; shop_id: string; name: string; address: string };
type RawService = {
  id: string;
  shop_id: string;
  category_id: string;
  name: string;
  price: number | string;
  duration_minutes: number;
  is_active: boolean;
};
type RawCategory = {
  id: string;
  name: string;
  icon: string | null;
  sort_order: number;
  is_visible: boolean;
};
type RawAudit = {
  id: number | string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type AdminData = {
  users: AppUser[];
  shops: Shop[];
  categories: Category[];
  audit: AuditEntry[];
  activeServiceCount: number;
  bookingCount: number;
};

function client() {
  if (!supabase) {
    throw new Error("Supabase is not configured for the admin panel.");
  }
  return supabase;
}

function requireData<T>(
  result: { data: T | null; error: { message: string } | null },
): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("The database returned no data.");
  return result.data;
}

export async function loadAdminData(): Promise<AdminData> {
  const db = client();
  const [
    profilesResult,
    shopsResult,
    branchesResult,
    servicesResult,
    categoriesResult,
    auditResult,
    bookingsResult,
  ] =
    await Promise.all([
      db.rpc("admin_list_users"),
      db.from("shops").select("id,owner_id,business_name,status,phone,created_at"),
      db.from("shop_branches").select("id,shop_id,name,address"),
      db.from("services").select("id,shop_id,category_id,name,price,duration_minutes,is_active"),
      db.from("service_categories").select("id,name,icon,sort_order,is_visible").order("sort_order"),
      db
        .from("admin_audit_logs")
        .select("id,actor_id,action,target_type,target_id,metadata,created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      db.from("bookings").select("id", { count: "exact", head: true }),
    ]);

  const profiles = requireData(profilesResult) as RawProfile[];
  const shops = requireData(shopsResult) as RawShop[];
  const branches = requireData(branchesResult) as RawBranch[];
  const services = requireData(servicesResult) as RawService[];
  const rawCategories = requireData(categoriesResult) as RawCategory[];
  const auditRows = requireData(auditResult) as RawAudit[];
  if (bookingsResult.error) throw new Error(bookingsResult.error.message);

  const users: AppUser[] = profiles.map((profile) => ({
    id: profile.id,
    name: profile.display_name?.trim() || profile.email || profile.id,
    email: profile.email || "",
    role: profile.role,
    joined: profile.created_at,
  }));
  const usersById = new Map(users.map((user) => [user.id, user]));
  const categories: Category[] = rawCategories.map((category) => ({
    id: category.id,
    name: category.name,
    icon: category.icon || "🔧",
    active: category.is_visible,
    sortOrder: category.sort_order,
  }));
  const categoriesById = new Map(categories.map((category) => [category.id, category]));

  const shopsById = new Map<string, Shop>();
  const branchesByShop = new Map<string, RawBranch[]>();
  const servicesByShop = new Map<string, RawService[]>();

  for (const branch of branches) {
    const list = branchesByShop.get(branch.shop_id) ?? [];
    list.push(branch);
    branchesByShop.set(branch.shop_id, list);
  }
  for (const service of services) {
    const list = servicesByShop.get(service.shop_id) ?? [];
    list.push(service);
    servicesByShop.set(service.shop_id, list);
  }

  const mappedShops: Shop[] = shops.map((shop) => {
    const owner = usersById.get(shop.owner_id);
    const shopServices = servicesByShop.get(shop.id) ?? [];
    const serviceGroups = new Map<string, Shop["groups"][number]["items"]>();
    for (const service of shopServices) {
      const items = serviceGroups.get(service.category_id) ?? [];
      items.push({
        id: service.id,
        title: service.name,
        price: Number(service.price),
        minutes: service.duration_minutes,
      });
      serviceGroups.set(service.category_id, items);
    }

    const mapped: Shop = {
      id: shop.id,
      name: shop.business_name,
      ownerName: owner?.name || shop.owner_id,
      ownerEmail: owner?.email || "",
      phone: shop.phone || "",
      status: shop.status,
      createdAt: shop.created_at,
      branches: (branchesByShop.get(shop.id) ?? []).map(({ id, name, address }) => ({
        id,
        name,
        address,
      })),
      groups: [...serviceGroups.entries()].map(([categoryId, items]) => ({
        categoryId,
        items,
      })),
    };
    shopsById.set(shop.id, mapped);
    return mapped;
  });

  const audit: AuditEntry[] = auditRows.map((entry) => {
    const target =
      entry.target_type === "shop"
        ? shopsById.get(entry.target_id ?? "")?.name
        : entry.target_type === "service_category"
          ? categoriesById.get(entry.target_id ?? "")?.name
          : usersById.get(entry.target_id ?? "")?.email;
    return {
      id: entry.id,
      when: new Date(entry.created_at).toLocaleString(),
      admin: entry.actor_id
        ? usersById.get(entry.actor_id)?.email || entry.actor_id
        : "System",
      action: describeAuditAction(entry.action, entry.metadata),
      target: target || entry.target_id || entry.target_type,
    };
  });

  return {
    users,
    shops: mappedShops,
    categories,
    audit,
    activeServiceCount: services.filter((service) => service.is_active).length,
    bookingCount: bookingsResult.count ?? 0,
  };
}

function describeAuditAction(
  action: string,
  metadata: Record<string, unknown>,
): string {
  if (action === "shop_status_changed") {
    const after = metadata.after;
    if (after && typeof after === "object" && "status" in after) {
      return `Shop ${String(after.status)}`;
    }
    return "Shop status changed";
  }
  if (action === "profile_role_changed") return "User role changed";
  if (action.startsWith("service_category_")) {
    return `Category ${action.slice("service_category_".length)}`;
  }
  return action.replaceAll("_", " ");
}

export async function updateShopStatus(
  id: string,
  status: ShopStatus,
): Promise<void> {
  const { error } = await client().from("shops").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createCategory(
  name: string,
  icon: string,
  sortOrder: number,
): Promise<void> {
  const { error } = await client().from("service_categories").insert({
    name,
    icon: icon || null,
    sort_order: sortOrder,
    is_visible: true,
  });
  if (error) throw new Error(error.message);
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await client()
    .from("service_categories")
    .delete()
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateCategory(
  id: string,
  values: { name?: string; is_visible?: boolean },
): Promise<void> {
  const { error } = await client()
    .from("service_categories")
    .update(values)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function reorderCategories(ids: string[]): Promise<void> {
  const { error } = await client().rpc("admin_reorder_service_categories", {
    p_category_ids: ids,
  });
  if (error) throw new Error(error.message);
}

export async function updateUserRole(id: string, role: Role): Promise<void> {
  const { error } = await client().rpc("admin_set_profile_role", {
    p_user_id: id,
    p_role: role,
  });
  if (error) throw new Error(error.message);
}
