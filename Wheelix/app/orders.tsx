import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";

type Booking = {
  id: string;
  customer_id: string;
  service_id: string;
  shop_id: string;
  branch_id: string;
  start_time: string;
  status: string;
  payment_method: string;
  payment_status: string;
  price_at_booking: number;
};

type BookingDisplay = Booking & {
  serviceName: string;
  shopName: string;
  branchName: string;
};

export default function OrdersPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setLoading(false);
      setError(userError?.message ?? "Sign in to see your bookings.");
      return;
    }

    const bookingResult = await supabase
      .from("bookings")
      .select("id,customer_id,service_id,shop_id,branch_id,start_time,status,payment_method,payment_status,price_at_booking")
      .eq("customer_id", userData.user.id)
      .order("start_time", { ascending: false });
    if (bookingResult.error) {
      setError(bookingResult.error.message);
      setLoading(false);
      return;
    }

    const rows = (bookingResult.data ?? []) as Booking[];
    const serviceIds = [...new Set(rows.map((row) => row.service_id))];
    const shopIds = [...new Set(rows.map((row) => row.shop_id))];
    const branchIds = [...new Set(rows.map((row) => row.branch_id))];
    const [servicesResult, shopsResult, branchesResult] = await Promise.all([
      serviceIds.length
        ? supabase.from("services").select("id,name").in("id", serviceIds)
        : Promise.resolve({ data: [], error: null }),
      shopIds.length
        ? supabase.from("shops").select("id,business_name").in("id", shopIds)
        : Promise.resolve({ data: [], error: null }),
      branchIds.length
        ? supabase.from("shop_branches").select("id,name").in("id", branchIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const metadataError = servicesResult.error ?? shopsResult.error ?? branchesResult.error;
    if (metadataError) {
      setError(metadataError.message);
      setLoading(false);
      return;
    }

    const servicesById = new Map((servicesResult.data ?? []).map((item) => [item.id, item.name]));
    const shopsById = new Map((shopsResult.data ?? []).map((item) => [item.id, item.business_name]));
    const branchesById = new Map((branchesResult.data ?? []).map((item) => [item.id, item.name]));
    setBookings(rows.map((row) => ({
      ...row,
      serviceName: servicesById.get(row.service_id) ?? "Service details unavailable",
      shopName: shopsById.get(row.shop_id) ?? "Shop details unavailable",
      branchName: branchesById.get(row.branch_id) ?? "Branch details unavailable",
    })));
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadBookings();
    }, [loadBookings]),
  );

  const cancelBooking = async (booking: BookingDisplay) => {
    setUpdatingId(booking.id);
    const { error: updateError } = await supabase
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", booking.id)
      .eq("customer_id", booking.customer_id)
      .in("status", ["pending", "confirmed"]);
    setUpdatingId(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await loadBookings();
  };

  const confirmCancellation = (booking: BookingDisplay) => {
    Alert.alert("Cancel booking?", "This will release your appointment request.", [
      { text: "Keep booking", style: "cancel" },
      { text: "Cancel booking", style: "destructive", onPress: () => void cancelBooking(booking) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={24} color="#191923" />
        </TouchableOpacity>
        <Text style={styles.title}>My bookings</Text>
        <TouchableOpacity onPress={() => void loadBookings()} accessibilityRole="button" accessibilityLabel="Refresh bookings">
          <Ionicons name="refresh" size={21} color="#A33622" />
        </TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator size="large" color="#A33622" style={{ marginTop: 50 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : bookings.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="calendar-outline" size={42} color="#A33622" />
          <Text style={styles.emptyTitle}>No bookings yet</Text>
          <Text style={styles.muted}>Your upcoming and past appointments will appear here.</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.replace("/home")}>
            <Text style={styles.buttonText}>Browse services</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {bookings.map((booking) => {
            const cancellable = booking.status === "pending" || booking.status === "confirmed";
            return (
              <View key={booking.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.serviceName}>{booking.serviceName}</Text>
                  <Text style={[styles.status, styles[`status_${booking.status}` as keyof typeof styles] ?? styles.status_default]}>
                    {booking.status.replace("_", " ")}
                  </Text>
                </View>
                <Text style={styles.shopName}>{booking.shopName} · {booking.branchName}</Text>
                <Text style={styles.muted}>{new Date(booking.start_time).toLocaleString()}</Text>
                <View style={styles.row}>
                  <Text style={styles.price}>{Number(booking.price_at_booking).toFixed(2)} EGP</Text>
                  <Text style={styles.muted}>{booking.payment_method} · {booking.payment_status}</Text>
                </View>
                {cancellable ? (
                  <TouchableOpacity
                    style={styles.cancelButton}
                    disabled={updatingId === booking.id}
                    onPress={() => confirmCancellation(booking)}
                  >
                    <Text style={styles.cancelText}>
                      {updatingId === booking.id ? "Cancelling…" : "Cancel booking"}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F7FA" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20 },
  title: { color: "#191923", fontSize: 20, fontWeight: "800" },
  list: { padding: 16, paddingTop: 0, gap: 12 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 16, gap: 9 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  serviceName: { flex: 1, color: "#191923", fontSize: 16, fontWeight: "800" },
  shopName: { color: "#454550", fontWeight: "700" },
  muted: { color: "#71717D", fontSize: 12 },
  price: { color: "#A33622", fontWeight: "800" },
  status: { color: "#3A3A45", backgroundColor: "#ECECF1", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, fontSize: 11, overflow: "hidden", textTransform: "capitalize" },
  status_pending: { color: "#8C5B00", backgroundColor: "#FFF0C2" },
  status_confirmed: { color: "#12633D", backgroundColor: "#DDF5E8" },
  status_in_progress: { color: "#1554A1", backgroundColor: "#DCEBFF" },
  status_completed: { color: "#12633D", backgroundColor: "#DDF5E8" },
  status_cancelled: { color: "#8B1E1E", backgroundColor: "#FFE1E1" },
  status_default: { color: "#3A3A45", backgroundColor: "#ECECF1" },
  cancelButton: { alignSelf: "flex-end", paddingVertical: 8 },
  cancelText: { color: "#B42318", fontWeight: "700" },
  error: { margin: 20, color: "#B42318", backgroundColor: "#FEE4E2", padding: 14, borderRadius: 10 },
  empty: { alignItems: "center", margin: 22, padding: 24, backgroundColor: "#FFFFFF", borderRadius: 16 },
  emptyTitle: { color: "#191923", fontSize: 19, fontWeight: "800", marginTop: 10, marginBottom: 5 },
  button: { backgroundColor: "#A33622", padding: 13, borderRadius: 10, marginTop: 16 },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
});
