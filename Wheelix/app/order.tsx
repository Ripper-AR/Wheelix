import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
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
import { Calendar } from "react-native-calendars";
import { supabase } from "@/lib/supabase";

const timeSlots = [
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM",
  "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
  "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM",
  "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM",
];

type ServiceDetails = {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
  shop_id: string;
  branch_id: string | null;
};

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function slotDateTime(dateString: string, slot: string) {
  const [time, ampm] = slot.split(" ");
  let [hour, minute] = time.split(":").map(Number);
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

function createIdempotencyKey() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
  });
}

export default function OrderPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ branchId?: string; serviceId?: string }>();
  const branchId = typeof params.branchId === "string" ? params.branchId : null;
  const serviceId = typeof params.serviceId === "string" ? params.serviceId : null;
  const today = localDateString(new Date());
  const [service, setService] = useState<ServiceDetails | null>(null);
  const [branchName, setBranchName] = useState("");
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 30_000);
    const firstTick = setTimeout(() => setCurrentTime(Date.now()), 0);
    return () => {
      clearInterval(timer);
      clearTimeout(firstTick);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!branchId || !serviceId) return () => {
      active = false;
    };

    void (async () => {
      setLoading(true);
      setError(null);
      const [serviceResult, branchResult] = await Promise.all([
        supabase
          .from("services")
          .select("id,name,price,duration_minutes,shop_id,branch_id")
          .eq("id", serviceId)
          .eq("is_active", true)
          .single(),
        supabase
          .from("shop_branches")
          .select("id,name,shop_id")
          .eq("id", branchId)
          .eq("is_active", true)
          .single(),
      ]);
      if (!active) return;
      if (serviceResult.error || branchResult.error) {
        setError(serviceResult.error?.message ?? branchResult.error?.message ?? "Could not load booking details.");
      } else if (
        serviceResult.data.shop_id !== branchResult.data.shop_id ||
        (serviceResult.data.branch_id && serviceResult.data.branch_id !== branchId)
      ) {
        setError("This service is not available at the selected branch.");
      } else {
        setService(serviceResult.data);
        setBranchName(branchResult.data.name);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [branchId, serviceId]);

  const isPastSlot = (slot: string) =>
    selectedDate === today && (
      currentTime === 0 || slotDateTime(selectedDate, slot).getTime() <= currentTime
    );

  const submitBooking = async () => {
    if (!service || !branchId || !selectedTime) {
      Alert.alert("Choose a time", "Select an available appointment time to continue.");
      return;
    }
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      Alert.alert("Sign in required", "Please sign in before placing a booking.");
      router.push("/login");
      return;
    }

    setSubmitting(true);
    setError(null);
    const requestKey = idempotencyKey ?? createIdempotencyKey();
    setIdempotencyKey(requestKey);
    const { data, error: bookingError } = await supabase.rpc("create_atomic_booking", {
      p_branch_id: branchId,
      p_service_id: service.id,
      p_start_time: slotDateTime(selectedDate, selectedTime).toISOString(),
      p_payment_method: "cash",
      p_idempotency_key: requestKey,
      p_notes: null,
    });
    setSubmitting(false);

    if (bookingError) {
      if (bookingError.message.includes("SLOT_UNAVAILABLE")) {
        setError("That time was just taken. Choose another appointment time.");
      } else if (bookingError.message.includes("SHOP_NOT_APPROVED") || bookingError.message.includes("BRANCH_UNAVAILABLE")) {
        setError("This shop or branch is no longer available for bookings.");
      } else {
        setError(bookingError.message);
      }
      return;
    }
    if (!data) {
      setError("The booking was not confirmed by the server. Please try again.");
      return;
    }
    setBookingId(data);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={24} color="#191923" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Book a service</Text>
          <View style={{ width: 24 }} />
        </View>

        {!branchId || !serviceId ? (
          <View style={styles.messageCard}>
            <Text style={styles.error}>Choose a shop and service before booking.</Text>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => router.replace("/home")}>
              <Text style={styles.secondaryButtonText}>Browse services</Text>
            </TouchableOpacity>
          </View>
        ) : loading ? (
          <ActivityIndicator color="#A33622" size="large" style={styles.loader} />
        ) : error && !service ? (
          <View style={styles.messageCard}>
            <Text style={styles.error}>{error}</Text>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => router.replace("/home")}>
              <Text style={styles.secondaryButtonText}>Browse services</Text>
            </TouchableOpacity>
          </View>
        ) : bookingId ? (
          <View style={styles.messageCard}>
            <Ionicons name="checkmark-circle" size={54} color="#2E8B57" />
            <Text style={styles.successTitle}>Booking request received</Text>
            <Text style={styles.bodyText}>The shop will confirm your booking. Payment is cash on arrival.</Text>
            <Text style={styles.bookingReference}>Booking ID: {bookingId}</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace("/profile")}>
              <Text style={styles.primaryButtonText}>View my bookings</Text>
            </TouchableOpacity>
          </View>
        ) : service ? (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.bodyText}>{branchName}</Text>
              <View style={styles.summaryFooter}>
                <Text style={styles.price}>{Number(service.price).toFixed(2)} EGP</Text>
                <Text style={styles.bodyText}>{service.duration_minutes} min</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Choose a date</Text>
            <Calendar
              minDate={today}
              onDayPress={(day) => {
                setSelectedDate(day.dateString);
                setSelectedTime(null);
                setIdempotencyKey(null);
              }}
              markedDates={{
                [selectedDate]: { selected: true, selectedColor: "#A33622" },
              }}
              theme={{
                todayTextColor: "#A33622",
                arrowColor: "#A33622",
                selectedDayTextColor: "#fff",
                monthTextColor: "#191923",
                textMonthFontWeight: "700",
              }}
              style={styles.calendar}
            />

            <Text style={styles.sectionTitle}>Choose a time</Text>
            <Text style={styles.bodyText}>Availability is verified securely when you confirm.</Text>
            <View style={styles.timeGrid}>
              {timeSlots.map((slot) => {
                const disabled = isPastSlot(slot);
                const selected = selectedTime === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    disabled={disabled}
                    onPress={() => {
                      setSelectedTime(slot);
                      setIdempotencyKey(null);
                    }}
                    style={[styles.timeButton, selected && styles.timeButtonSelected, disabled && styles.timeButtonDisabled]}
                  >
                    <Text style={[styles.timeText, selected && styles.timeTextSelected, disabled && styles.timeTextDisabled]}>
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Payment</Text>
            <View style={styles.paymentCard}>
              <Ionicons name="cash-outline" size={24} color="#A33622" />
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentTitle}>Cash on arrival</Text>
                <Text style={styles.bodyText}>No card details are collected or stored.</Text>
              </View>
              <Ionicons name="checkmark-circle" size={22} color="#2E8B57" />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity
              style={[styles.primaryButton, (!selectedTime || submitting) && styles.buttonDisabled]}
              disabled={!selectedTime || submitting}
              onPress={() => void submitBooking()}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Request booking</Text>
              )}
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F7FA" },
  content: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#191923" },
  loader: { marginTop: 60 },
  summaryCard: { backgroundColor: "#FFFFFF", padding: 18, borderRadius: 16, marginBottom: 24 },
  serviceName: { color: "#191923", fontSize: 19, fontWeight: "800" },
  bodyText: { color: "#71717D", fontSize: 13, lineHeight: 19 },
  summaryFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 15 },
  price: { color: "#A33622", fontSize: 18, fontWeight: "800" },
  sectionTitle: { color: "#191923", fontSize: 17, fontWeight: "800", marginTop: 18, marginBottom: 10 },
  calendar: { borderRadius: 14, overflow: "hidden", marginBottom: 4 },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10, marginTop: 12 },
  timeButton: { width: "23%", paddingVertical: 11, borderRadius: 10, backgroundColor: "#FFFFFF", alignItems: "center" },
  timeButtonSelected: { backgroundColor: "#A33622" },
  timeButtonDisabled: { backgroundColor: "#E8E8EC" },
  timeText: { color: "#363640", fontSize: 12, fontWeight: "700" },
  timeTextSelected: { color: "#FFFFFF" },
  timeTextDisabled: { color: "#A2A2AA" },
  paymentCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF", padding: 16, borderRadius: 14, marginBottom: 20 },
  paymentTitle: { color: "#191923", fontSize: 14, fontWeight: "800", marginBottom: 2 },
  primaryButton: { minHeight: 50, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#A33622", marginTop: 18 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  buttonDisabled: { opacity: 0.5 },
  messageCard: { alignItems: "center", backgroundColor: "#FFFFFF", padding: 22, borderRadius: 16, marginTop: 30 },
  successTitle: { color: "#191923", fontSize: 20, fontWeight: "800", marginTop: 12, marginBottom: 8 },
  bookingReference: { color: "#71717D", fontSize: 12, marginTop: 14, textAlign: "center" },
  secondaryButton: { backgroundColor: "#A33622", padding: 13, borderRadius: 10, marginTop: 18 },
  secondaryButtonText: { color: "#FFFFFF", fontWeight: "800" },
  error: { color: "#B42318", backgroundColor: "#FEE4E2", padding: 12, borderRadius: 10, overflow: "hidden", marginTop: 14 },
});
