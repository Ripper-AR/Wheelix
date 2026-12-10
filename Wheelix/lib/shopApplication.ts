import { supabase } from "./supabase";

export type ShopApplicationBranch = {
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
};

export type ShopApplication = {
  applicationKey: string;
  businessName: string;
  phone: string;
  branches: ShopApplicationBranch[];
};

export function parseShopApplication(value: unknown): ShopApplication | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.applicationKey !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(candidate.applicationKey) ||
    typeof candidate.businessName !== "string" ||
    typeof candidate.phone !== "string" ||
    !Array.isArray(candidate.branches)
  ) return null;

  const branches: ShopApplicationBranch[] = [];
  for (const item of candidate.branches) {
    if (!item || typeof item !== "object") return null;
    const branch = item as Record<string, unknown>;
    if (typeof branch.address !== "string" || typeof branch.name !== "string") return null;
    const latitude = branch.latitude;
    const longitude = branch.longitude;
    if (
      (latitude !== null && typeof latitude !== "number") ||
      (longitude !== null && typeof longitude !== "number")
    ) return null;
    branches.push({
      name: branch.name,
      address: branch.address,
      latitude: latitude as number | null,
      longitude: longitude as number | null,
    });
  }
  if (!candidate.businessName.trim() || branches.length < 1 || branches.length > 10) return null;
  return {
    applicationKey: candidate.applicationKey,
    businessName: candidate.businessName.trim(),
    phone: candidate.phone,
    branches,
  };
}

export async function createPendingShopApplication(application: ShopApplication) {
  const { data, error } = await supabase.rpc("create_shop_application", {
    p_application_key: application.applicationKey,
    p_business_name: application.businessName,
    p_phone: application.phone || null,
    p_branches: application.branches,
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The shop application was not saved.");
  return data;
}

export function createShopApplicationKey() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    return (character === "x" ? random : (random & 0x3) | 0x8).toString(16);
  });
}
