import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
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
import {
  createPendingShopApplication,
  createShopApplicationKey,
} from "@/lib/shopApplication";

type BookingStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
type ShopBranch = { id: string; shop_id: string; name: string };
type BookingCard = {
  id: string;
  start_time: string;
  status: BookingStatus;
  payment_method: string;
  payment_status: string;
  price_at_booking: number;
  customerName: string;
  serviceName: string;
  branchName: string;
};

const NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus[]>> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "cancelled"],
  in_progress: ["completed"],
};

export default function HomeShop() {
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingCard[]>([]);
  const [branches, setBranches] = useState<ShopBranch[]>([]);
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noShop, setNoShop] = useState(false);
  const [canApplyForShop, setCanApplyForShop] = useState(false);
  const [shopStatus, setShopStatus] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [applicationKey] = useState(createShopApplicationKey);
  const [applicationError, setApplicationError] = useState<string | null>(null);
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setError(null);
    setNoShop(false);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData.user) {
      setError(authError?.message ?? "Sign in to access the shop portal.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const [ownedResult, employeeResult, profileResult] = await Promise.all([
      supabase.from("shops").select("id").eq("owner_id", userData.user.id),
      supabase.from("shop_employees").select("shop_id").eq("user_id", userData.user.id).eq("is_active", true),
      supabase.from("profiles").select("role").eq("id", userData.user.id).single(),
    ]);
    if (ownedResult.error || employeeResult.error || profileResult.error) {
      setError(
        ownedResult.error?.message ??
        employeeResult.error?.message ??
        profileResult.error?.message ??
        "Could not load your shops.",
      );
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setCanApplyForShop(profileResult.data.role === "shop_owner");

    const shopIds = [...new Set([
      ...(ownedResult.data ?? []).map((shop) => shop.id),
      ...(employeeResult.data ?? []).map((employee) => employee.shop_id),
    ])];
    if (shopIds.length === 0) {
      setNoShop(true);
      setShopStatus(null);
      setBranches([]);
      setBookings([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const statusResult = await supabase
      .from("shops")
      .select("id,status")
      .in("id", shopIds);
    if (statusResult.error) {
      setError(statusResult.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const approvedShopIds = (statusResult.data ?? [])
      .filter((shop) => shop.status === "approved")
      .map((shop) => shop.id);
    setShopStatus(
      approvedShopIds.length > 0
        ? "approved"
        : statusResult.data?.[0]?.status ?? null,
    );
    if (approvedShopIds.length === 0) {
      setBranches([]);
      setBookings([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const branchResult = await supabase
      .from("shop_branches")
      .select("id,shop_id,name")
      .in("shop_id", approvedShopIds)
      .eq("is_active", true);
    if (branchResult.error) {
      setError(branchResult.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const nextBranches = branchResult.data ?? [];
    setBranches(nextBranches);
    const branchIds = nextBranches.map((branch) => branch.id);
    if (branchIds.length === 0) {
      setBookings([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const bookingResult = await supabase
      .from("bookings")
      .select("id,customer_id,service_id,branch_id,start_time,status,payment_method,payment_status,price_at_booking")
      .in("branch_id", branchIds)
      .order("start_time", { ascending: true });
    if (bookingResult.error) {
      setError(bookingResult.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const rows = bookingResult.data ?? [];
    const customerIds = [...new Set(rows.map((row) => row.customer_id))];
    const serviceIds = [...new Set(rows.map((row) => row.service_id))];
    const [profilesResult, servicesResult] = await Promise.all([
      customerIds.length
        ? supabase.from("profiles").select("id,display_name").in("id", customerIds)
        : Promise.resolve({ data: [], error: null }),
      serviceIds.length
        ? supabase.from("services").select("id,name").in("id", serviceIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (profilesResult.error || servicesResult.error) {
      setError(profilesResult.error?.message ?? servicesResult.error?.message ?? "Could not load booking details.");
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const profiles = new Map((profilesResult.data ?? []).map((profile) => [profile.id, profile.display_name]));
    const services = new Map((servicesResult.data ?? []).map((service) => [service.id, service.name]));
    const branchNames = new Map(nextBranches.map((branch) => [branch.id, branch.name]));
    setBookings(rows.map((row) => ({
      id: row.id,
      start_time: row.start_time,
      status: row.status,
      payment_method: row.payment_method,
      payment_status: row.payment_status,
      price_at_booking: Number(row.price_at_booking),
      customerName: profiles.get(row.customer_id) || "Customer",
      serviceName: services.get(row.service_id) || "Service",
      branchName: branchNames.get(row.branch_id) || "Branch",
    })));
    setLoading(false);
    setRefreshing(false);
  }, []);

  const submitShopApplication = async () => {
    const normalizedBusinessName = businessName.trim();
    const normalizedAddress = branchAddress.trim();
    if (!normalizedBusinessName || !normalizedAddress) {
      setApplicationError("Enter your business name and branch address.");
      return;
    }

    setSubmittingApplication(true);
    setApplicationError(null);
    try {
      await createPendingShopApplication({
        applicationKey,
        businessName: normalizedBusinessName,
        phone: phone.trim(),
        branches: [{
          name: branchName.trim() || "Main Branch",
          address: normalizedAddress,
          latitude: null,
          longitude: null,
        }],
      });
      await loadDashboard();
    } catch (submitError) {
      setApplicationError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit the shop application. Please try again.",
      );
    } finally {
      setSubmittingApplication(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard]),
  );

  const updateStatus = async (booking: BookingCard, status: BookingStatus) => {
    setUpdatingId(booking.id);
    const { error: updateError } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", booking.id);
    setUpdatingId(null);
    if (updateError) {
      Alert.alert("Could not update booking", updateError.message);
      return;
    }
    await loadDashboard();
  };

  const recordCashPayment = async (booking: BookingCard) => {
    setUpdatingId(booking.id);
    const { error: paymentError } = await supabase.rpc("mark_cash_booking_paid", {
      p_booking_id: booking.id,
    });
    setUpdatingId(null);
    if (paymentError) {
      Alert.alert("Could not record cash payment", paymentError.message);
      return;
    }
    await loadDashboard();
  };

  const visibleBookings = bookings.filter((booking) =>
    branchFilter === "all" || branches.find((branch) => branch.name === booking.branchName)?.id === branchFilter,
  );
  const todayKey = new Date().toDateString();
  const todaysBookings = visibleBookings.filter((booking) => new Date(booking.start_time).toDateString() === todayKey);
  const activeCount = todaysBookings.filter((booking) =>
    booking.status === "confirmed" || booking.status === "in_progress",
  ).length;
  const paidRevenue = todaysBookings
    .filter((booking) => booking.payment_status === "paid")
    .reduce((sum, booking) => sum + booking.price_at_booking, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>WHEELIX SHOP PORTAL</Text>
          <Text style={styles.title}>Bookings & operations</Text>
        </View>
        <TouchableOpacity
          onPress={async () => {
            const { error: signOutError } = await supabase.auth.signOut();
            if (signOutError) Alert.alert("Could not sign out", signOutError.message);
            else router.replace("/ShopUI/loginShop");
          }}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={23} color="#A33622" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          void loadDashboard();
        }} tintColor="#A33622" />}
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <ActivityIndicator size="large" color="#A33622" style={{ marginTop: 35 }} /> : null}
        {!loading && !error && noShop && canApplyForShop ? (
          <View style={styles.applicationCard}>
            <Text style={styles.sectionTitle}>Register your shop</Text>
            <Text style={styles.meta}>
              Submit your business and first branch for admin review. You can manage the shop after it is approved.
            </Text>
            <TextInput
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="Business name"
              placeholderTextColor="#8B8B95"
              style={styles.applicationInput}
              maxLength={160}
              accessibilityLabel="Business name"
            />
            <TextInput
              value={branchName}
              onChangeText={setBranchName}
              placeholder="Branch name (optional)"
              placeholderTextColor="#8B8B95"
              style={styles.applicationInput}
              accessibilityLabel="Branch name"
            />
            <TextInput
              value={branchAddress}
              onChangeText={setBranchAddress}
              placeholder="Branch address"
              placeholderTextColor="#8B8B95"
              style={styles.applicationInput}
              accessibilityLabel="Branch address"
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Business phone (optional)"
              placeholderTextColor="#8B8B95"
              keyboardType="phone-pad"
              style={styles.applicationInput}
              accessibilityLabel="Business phone"
            />
            {applicationError ? <Text style={styles.error}>{applicationError}</Text> : null}
            <TouchableOpacity
              style={styles.applicationButton}
              onPress={() => void submitShopApplication()}
              disabled={submittingApplication}
              accessibilityRole="button"
            >
              <Text style={styles.applicationButtonText}>
                {submittingApplication ? "Submitting…" : "Submit for review"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {!loading && !error && noShop && !canApplyForShop ? (
          <Text style={styles.error}>
            No shop is linked to this account yet. Ask the shop owner or an administrator to link you to a shop.
          </Text>
        ) : null}
        {!loading && !error && !noShop && shopStatus && shopStatus !== "approved" ? (
          <Text style={styles.statusNotice}>
            {shopStatus === "pending"
              ? "Your shop application is pending admin review. Shop operations will be available after approval."
              : `Your shop is ${shopStatus}. Contact an administrator for help.`}
          </Text>
        ) : null}
        {!loading && !error && !noShop && shopStatus === "approved" ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.branchFilters}>
              <TouchableOpacity
                onPress={() => setBranchFilter("all")}
                style={[styles.branchChip, branchFilter === "all" && styles.branchChipActive]}
              >
                <Text style={[styles.branchChipText, branchFilter === "all" && styles.branchChipTextActive]}>All branches</Text>
              </TouchableOpacity>
              {branches.map((branch) => (
                <TouchableOpacity
                  key={branch.id}
                  onPress={() => setBranchFilter(branch.id)}
                  style={[styles.branchChip, branchFilter === branch.id && styles.branchChipActive]}
                >
                  <Text style={[styles.branchChipText, branchFilter === branch.id && styles.branchChipTextActive]}>{branch.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{todaysBookings.length}</Text>
                <Text style={styles.statLabel}>Today&apos;s bookings</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{activeCount}</Text>
                <Text style={styles.statLabel}>In progress</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>EGP {paidRevenue.toFixed(0)}</Text>
                <Text style={styles.statLabel}>Paid today</Text>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Bookings</Text>
              <TouchableOpacity onPress={() => void loadDashboard()} accessibilityLabel="Refresh bookings">
                <Ionicons name="refresh" size={20} color="#A33622" />
              </TouchableOpacity>
            </View>
            {visibleBookings.length === 0 ? (
              <Text style={styles.empty}>No bookings for this branch yet.</Text>
            ) : visibleBookings.map((booking) => (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceName}>{booking.serviceName}</Text>
                    <Text style={styles.customerName}>{booking.customerName}</Text>
                  </View>
                  <Text style={styles.status}>{booking.status.replace("_", " ")}</Text>
                </View>
                <Text style={styles.meta}>{booking.branchName} · {new Date(booking.start_time).toLocaleString()}</Text>
                <Text style={styles.meta}>EGP {booking.price_at_booking.toFixed(2)} · {booking.payment_status}</Text>
                {booking.status === "completed" &&
                booking.payment_method === "cash" &&
                booking.payment_status === "unpaid" ? (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      disabled={updatingId === booking.id}
                      onPress={() => void recordCashPayment(booking)}
                      style={styles.actionButton}
                    >
                      <Text style={styles.actionText}>
                        {updatingId === booking.id ? "Updating…" : "Record cash payment"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
                {(NEXT_STATUS[booking.status] ?? []).length ? (
                  <View style={styles.actions}>
                    {(NEXT_STATUS[booking.status] ?? []).map((next) => (
                      <TouchableOpacity
                        key={next}
                        disabled={updatingId === booking.id}
                        onPress={() => void updateStatus(booking, next)}
                        style={[styles.actionButton, next === "cancelled" && styles.cancelButton]}
                      >
                        <Text style={[styles.actionText, next === "cancelled" && styles.cancelText]}>
                          {updatingId === booking.id ? "Updating…" : next.replace("_", " ")}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}

            <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push("/ShopUI/services")}>
              <Ionicons name="construct-outline" size={18} color="#A33622" />
              <Text style={styles.secondaryButtonText}>Manage services</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push("/ShopUI/employees")}>
              <Ionicons name="people-outline" size={18} color="#A33622" />
              <Text style={styles.secondaryButtonText}>Manage employees</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F7FA" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20 },
  eyebrow: { color: "#A33622", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: "#191923", fontSize: 20, fontWeight: "800", marginTop: 4 },
  content: { padding: 16, paddingTop: 0, paddingBottom: 36 },
  error: { color: "#B42318", backgroundColor: "#FEE4E2", padding: 14, borderRadius: 12, marginTop: 10 },
  statusNotice: { color: "#78520A", backgroundColor: "#FFF0C2", padding: 14, borderRadius: 12, marginTop: 10 },
  applicationCard: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 14, marginTop: 10 },
  applicationInput: { minHeight: 48, borderWidth: 1, borderColor: "#DEDEE4", borderRadius: 10, paddingHorizontal: 12, marginTop: 12, color: "#191923", backgroundColor: "#FFFFFF" },
  applicationButton: { backgroundColor: "#A33622", borderRadius: 10, padding: 14, alignItems: "center", marginTop: 14 },
  applicationButtonText: { color: "#FFFFFF", fontWeight: "800" },
  branchFilters: { marginBottom: 16, flexGrow: 0 },
  branchChip: { paddingHorizontal: 13, paddingVertical: 9, backgroundColor: "#FFFFFF", borderRadius: 20, marginRight: 8 },
  branchChipActive: { backgroundColor: "#A33622" },
  branchChipText: { color: "#575762", fontWeight: "700" },
  branchChipTextActive: { color: "#FFFFFF" },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 22 },
  statCard: { flex: 1, minHeight: 82, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 12, justifyContent: "center" },
  statValue: { color: "#191923", fontSize: 18, fontWeight: "800" },
  statLabel: { color: "#71717D", fontSize: 10, marginTop: 4 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { color: "#191923", fontSize: 18, fontWeight: "800" },
  empty: { color: "#71717D", textAlign: "center", padding: 28, backgroundColor: "#FFFFFF", borderRadius: 14 },
  bookingCard: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 15, marginBottom: 10 },
  bookingTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  serviceName: { color: "#191923", fontSize: 15, fontWeight: "800" },
  customerName: { color: "#575762", marginTop: 3, fontWeight: "600" },
  status: { color: "#8C5B00", backgroundColor: "#FFF0C2", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, fontSize: 11, overflow: "hidden", textTransform: "capitalize" },
  meta: { color: "#71717D", fontSize: 12, marginTop: 7 },
  actions: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: 8, marginTop: 12 },
  actionButton: { backgroundColor: "#A33622", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 },
  actionText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", textTransform: "capitalize" },
  cancelButton: { backgroundColor: "#FEE4E2" },
  cancelText: { color: "#B42318" },
  secondaryButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#FFFFFF", padding: 14, borderRadius: 12, marginTop: 10 },
  secondaryButtonText: { color: "#A33622", fontWeight: "800" },
});
