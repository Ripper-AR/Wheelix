import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";

type Branch = { id: string; shop_id: string; name: string };
type Category = { id: string; name: string };
type ShopService = {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
  capacity_per_slot: number;
  is_active: boolean;
  branch_id: string | null;
  category_id: string;
};

export default function ShopServices() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ShopService[]>([]);
  const [branchId, setBranchId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("30");
  const [capacity, setCapacity] = useState("1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Sign in to manage your services.");

      const [ownedResult, employeeResult, categoriesResult] = await Promise.all([
        supabase.from("shops").select("id").eq("owner_id", user.id),
        supabase.from("shop_employees").select("shop_id").eq("user_id", user.id).eq("is_active", true),
        supabase.from("service_categories").select("id,name").eq("is_visible", true).order("sort_order"),
      ]);
      if (ownedResult.error) throw ownedResult.error;
      if (employeeResult.error) throw employeeResult.error;
      if (categoriesResult.error) throw categoriesResult.error;

      const shopIds = [...new Set([
        ...(ownedResult.data ?? []).map((shop) => shop.id),
        ...(employeeResult.data ?? []).map((employee) => employee.shop_id),
      ])];
      if (shopIds.length === 0) {
        setBranches([]);
        setCategories(categoriesResult.data ?? []);
        setServices([]);
        throw new Error("No shop is linked to this account yet.");
      }

      const [branchesResult, servicesResult] = await Promise.all([
        supabase.from("shop_branches").select("id,shop_id,name")
          .in("shop_id", shopIds).eq("is_active", true).order("name"),
        supabase.from("services").select("id,name,price,duration_minutes,capacity_per_slot,is_active,branch_id,category_id")
          .in("shop_id", shopIds).order("created_at", { ascending: false }),
      ]);
      if (branchesResult.error) throw branchesResult.error;
      if (servicesResult.error) throw servicesResult.error;

      const nextBranches = branchesResult.data ?? [];
      setBranches(nextBranches);
      setCategories(categoriesResult.data ?? []);
      setServices(servicesResult.data ?? []);
      setBranchId((current) => nextBranches.some((branch) => branch.id === current)
        ? current
        : nextBranches[0]?.id ?? "");
      setCategoryId((current) => (categoriesResult.data ?? []).some((category) => category.id === current)
        ? current
        : categoriesResult.data?.[0]?.id ?? "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your service catalogue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadData();
  }, [loadData]));

  const addService = async () => {
    setError(null);
    setNotice(null);
    const trimmedName = name.trim();
    const numericPrice = Number(price);
    const numericDuration = Number(duration);
    const numericCapacity = Number(capacity);
    if (!branchId || !categoryId) {
      setError("Choose an active branch and service category.");
      return;
    }
    if (!trimmedName || trimmedName.length > 160) {
      setError("Enter a service name of 1–160 characters.");
      return;
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(price.trim()) || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Enter a valid non-negative price with up to 2 decimal places.");
      return;
    }
    if (!Number.isInteger(numericDuration) || numericDuration < 1 || numericDuration > 1440) {
      setError("Duration must be between 1 and 1440 minutes.");
      return;
    }
    if (!Number.isInteger(numericCapacity) || numericCapacity < 1 || numericCapacity > 1000) {
      setError("Capacity must be between 1 and 1000 per slot.");
      return;
    }

    const branch = branches.find((item) => item.id === branchId);
    if (!branch) {
      setError("The selected branch is no longer available.");
      return;
    }

    setSaving(true);
    const { error: insertError } = await supabase.from("services").insert({
      shop_id: branch.shop_id,
      branch_id: branch.id,
      category_id: categoryId,
      name: trimmedName,
      description: description.trim() || null,
      price: numericPrice,
      currency: "EGP",
      duration_minutes: numericDuration,
      capacity_per_slot: numericCapacity,
      is_active: true,
    });
    setSaving(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    setName("");
    setDescription("");
    setPrice("");
    setDuration("30");
    setCapacity("1");
    setNotice("Service saved. It will appear publicly after its shop is approved.");
    await loadData();
  };

  const toggleService = async (service: ShopService) => {
    setUpdatingId(service.id);
    setError(null);
    setNotice(null);
    const { error: updateError } = await supabase.from("services")
      .update({ is_active: !service.is_active })
      .eq("id", service.id);
    setUpdatingId(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setNotice(service.is_active ? "Service hidden from customers." : "Service activated.");
    await loadData();
  };

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const branchNames = new Map(branches.map((branch) => [branch.id, branch.name]));

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={23} color="#191923" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>WHEELIX SHOP PORTAL</Text>
          <Text style={styles.title}>Service catalogue</Text>
        </View>
        <TouchableOpacity onPress={() => void loadData()} accessibilityRole="button" accessibilityLabel="Refresh services">
          <Ionicons name="refresh" size={21} color="#A33622" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {loading ? <ActivityIndicator size="large" color="#A33622" style={styles.loader} /> : (
          <>
            <Text style={styles.sectionTitle}>Add a service</Text>
            <Text style={styles.hint}>Set the price and appointment duration customers will see.</Text>

            <Text style={styles.label}>Branch</Text>
            {branches.length === 0 ? (
              <Text style={styles.empty}>No active branches are available for this account.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                {branches.map((branch) => (
                  <Pressable key={branch.id} onPress={() => setBranchId(branch.id)}
                    style={[styles.chip, branchId === branch.id && styles.chipActive]}>
                    <Text style={[styles.chipText, branchId === branch.id && styles.chipTextActive]}>{branch.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <Text style={styles.label}>Category</Text>
            {categories.length === 0 ? (
              <Text style={styles.empty}>No visible categories are configured. Ask an administrator to add one.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                {categories.map((category) => (
                  <Pressable key={category.id} onPress={() => setCategoryId(category.id)}
                    style={[styles.chip, categoryId === category.id && styles.chipActive]}>
                    <Text style={[styles.chipText, categoryId === category.id && styles.chipTextActive]}>{category.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <TextInput value={name} onChangeText={setName} placeholder="Service name" style={styles.input}
              maxLength={160} accessibilityLabel="Service name" />
            <TextInput value={description} onChangeText={setDescription} placeholder="Description (optional)" style={[styles.input, styles.multiline]}
              multiline maxLength={2000} accessibilityLabel="Service description" />
            <View style={styles.numberRow}>
              <TextInput value={price} onChangeText={setPrice} placeholder="Price (EGP)" style={[styles.input, styles.numberInput]}
                keyboardType="decimal-pad" accessibilityLabel="Price in EGP" />
              <TextInput value={duration} onChangeText={setDuration} placeholder="Minutes" style={[styles.input, styles.numberInput]}
                keyboardType="number-pad" accessibilityLabel="Duration in minutes" />
              <TextInput value={capacity} onChangeText={setCapacity} placeholder="Capacity" style={[styles.input, styles.numberInput]}
                keyboardType="number-pad" accessibilityLabel="Capacity per slot" />
            </View>
            <TouchableOpacity onPress={() => void addService()} disabled={saving || loading || !branches.length || !categories.length}
              style={[styles.primaryButton, (saving || loading || !branches.length || !categories.length) && styles.disabled]}>
              <Text style={styles.primaryButtonText}>{saving ? "Saving…" : "Add service"}</Text>
            </TouchableOpacity>

            <Text style={[styles.sectionTitle, styles.listHeading]}>Your services</Text>
            {services.length === 0 ? (
              <Text style={styles.empty}>No services yet. Add one above to make your branch bookable.</Text>
            ) : services.map((service) => (
              <View key={service.id} style={styles.serviceCard}>
                <View style={styles.serviceDetails}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.meta}>
                    {categoryNames.get(service.category_id) ?? "Category"} · {branchNames.get(service.branch_id ?? "") ?? "All branches"}
                  </Text>
                  <Text style={styles.meta}>
                    EGP {Number(service.price).toFixed(2)} · {service.duration_minutes} min · capacity {service.capacity_per_slot}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => void toggleService(service)} disabled={updatingId === service.id}
                  accessibilityRole="switch" accessibilityState={{ checked: service.is_active }}>
                  <Text style={[styles.status, service.is_active ? styles.active : styles.inactive]}>
                    {updatingId === service.id ? "…" : service.is_active ? "Active" : "Hidden"}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F7FA" },
  header: { flexDirection: "row", alignItems: "center", gap: 14, padding: 20 },
  headerText: { flex: 1 },
  eyebrow: { color: "#A33622", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: "#191923", fontSize: 20, fontWeight: "800", marginTop: 4 },
  content: { padding: 16, paddingTop: 0, paddingBottom: 40 },
  loader: { marginTop: 40 },
  sectionTitle: { color: "#191923", fontSize: 18, fontWeight: "800", marginTop: 12 },
  hint: { color: "#71717D", fontSize: 13, marginTop: 5, marginBottom: 12 },
  label: { color: "#575762", fontSize: 12, fontWeight: "700", marginTop: 8, marginBottom: 4 },
  chipRow: { flexGrow: 0, marginBottom: 4 },
  chip: { backgroundColor: "#FFFFFF", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9, marginRight: 8 },
  chipActive: { backgroundColor: "#A33622" },
  chipText: { color: "#575762", fontWeight: "700", fontSize: 12 },
  chipTextActive: { color: "#FFFFFF" },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: "#E2E2E9", backgroundColor: "#FFFFFF", paddingHorizontal: 13, marginTop: 10, color: "#191923" },
  multiline: { minHeight: 72, paddingTop: 13, textAlignVertical: "top" },
  numberRow: { flexDirection: "row", gap: 8 },
  numberInput: { flex: 1, minWidth: 0 },
  primaryButton: { minHeight: 48, alignItems: "center", justifyContent: "center", backgroundColor: "#A33622", borderRadius: 12, marginTop: 12 },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "800" },
  disabled: { opacity: 0.55 },
  listHeading: { marginTop: 28, marginBottom: 10 },
  empty: { color: "#71717D", backgroundColor: "#FFFFFF", padding: 14, borderRadius: 12, marginTop: 8 },
  serviceCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, marginBottom: 9 },
  serviceDetails: { flex: 1 },
  serviceName: { color: "#191923", fontSize: 15, fontWeight: "800" },
  meta: { color: "#71717D", fontSize: 12, marginTop: 5 },
  status: { fontSize: 11, fontWeight: "800", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  active: { color: "#166534", backgroundColor: "#DCFCE7" },
  inactive: { color: "#71717D", backgroundColor: "#F1F1F4" },
  error: { color: "#B42318", backgroundColor: "#FEE4E2", padding: 14, borderRadius: 12, marginTop: 10 },
  notice: { color: "#166534", backgroundColor: "#DCFCE7", padding: 14, borderRadius: 12, marginTop: 10 },
});
