import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  StatusBar as NativeStatusBar,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import RefreshableScrollView from "../components/RefreshableScrollView";

type TabKey = "order" | "history";

type CartItem = {
  id: string;
  title: string;
  desc: string;
  price: string;
  icon: keyof typeof Ionicons.glyphMap;
};

type PastOrderItem = {
  id: string;
  title: string;
  date: string;
  price: string;
};

const CART_ITEMS: CartItem[] = [
  {
    id: "1",
    title: "Interior",
    desc: "We Work Dedicatedly towards spreading the awareness...",
    price: "150 EGP",
    icon: "car-outline",
  },
];

const IN_PROGRESS = {
  shopName: "Pak De Station",
  status: "Processing",
  date: "Today, 10:30 AM",
  services: ["Interior Cleaning", "Exterior Wash"],
};

const PAST_ORDERS: PastOrderItem[] = [
  { id: "1", title: "Quick Fix Garage", date: "21 Oct, 2023", price: "150 EGP" },
  { id: "2", title: "Auto Shine Pro", date: "22 Oct, 2023", price: "300 EGP" },
  { id: "3", title: "City Car Wash", date: "23 Oct, 2023", price: "450 EGP" },
];

export default function OrdersScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("order");
  const [isDarkMode, setIsDarkMode] = useState(true);

  const colors = isDarkMode
    ? {
        background: ["#13131B", "#191923", "#25252D"] as [string, string, string],
        surface: "#20202B",
        border: "#393944",
        text: "#F7F8FC",
        muted: "#AAAAB4",
        accent: "#A33622",
        serviceText: "#D0D0D8",
        navInactive: "#B8B8C0",
      }
    : {
        background: ["#FFFFFF", "#FAF6F3", "#F3F4F8"] as [string, string, string],
        surface: "#FFFFFF",
        border: "#F0E8E3",
        text: "#13131B",
        muted: "#786A63",
        accent: "#A33622",
        serviceText: "#55515A",
        navInactive: "#77717A",
      };

  const totalPrice = useMemo(() => {
    const total = CART_ITEMS.reduce((sum, item) => {
      const numeric = Number(item.price.replace(/[^\d.]/g, ""));
      return sum + (Number.isFinite(numeric) ? numeric : 0);
    }, 0);
    return `${total} EGP`;
  }, []);

  return (
    <SafeAreaView
      style={StyleSheet.flatten([styles.safe, { backgroundColor: colors.background[0] }])}
    >
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <LinearGradient colors={colors.background} style={StyleSheet.absoluteFill} />
      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
        }}
      >
        <RefreshableScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.headerRow}>
            <Pressable
              style={[
                styles.headerIconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>

            <View style={styles.headerTextWrap}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>My Orders</Text>
              <Text style={[styles.headerSubtitle, { color: colors.muted }]}>
                Track your active and previous bookings
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.modeToggle,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => setIsDarkMode((current) => !current)}
              accessibilityRole="switch"
              accessibilityLabel={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
              accessibilityState={{ checked: isDarkMode }}
            >
              <Ionicons
                name={isDarkMode ? "moon" : "sunny-outline"}
                size={18}
                color={colors.accent}
              />
              <View
                style={[
                  styles.modeToggleTrack,
                  { backgroundColor: isDarkMode ? colors.accent : "#D9D4D0" },
                ]}
              >
                <View
                  style={[
                    styles.modeToggleThumb,
                    { alignSelf: isDarkMode ? "flex-end" : "flex-start" },
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.tabsWrap,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              style={[styles.tabPill, tab === "order" && { backgroundColor: colors.accent }]}
              onPress={() => setTab("order")}
            >
              <Text
                style={[styles.tabText, { color: tab === "order" ? "#FFFFFF" : colors.muted }]}
              >
                Order
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabPill, tab === "history" && { backgroundColor: colors.accent }]}
              onPress={() => setTab("history")}
            >
              <Text
                style={[styles.tabText, { color: tab === "history" ? "#FFFFFF" : colors.muted }]}
              >
                History
              </Text>
            </TouchableOpacity>
          </View>

          {tab === "order" ? (
            <View>
              {CART_ITEMS.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.orderCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.orderIconWrap,
                      { backgroundColor: isDarkMode ? "#3A252B" : "#FFF1F2" },
                    ]}
                  >
                    <Ionicons name={item.icon} size={24} color={colors.accent} />
                  </View>

                  <View style={styles.orderTextWrap}>
                    <Text style={[styles.orderTitle, { color: colors.text }]}>{item.title}</Text>
                    <Text style={[styles.orderDesc, { color: colors.muted }]} numberOfLines={1}>
                      {item.desc}
                    </Text>
                    <Text style={[styles.orderPrice, { color: colors.accent }]}>{item.price}</Text>
                  </View>
                </View>
              ))}

              <View
                style={[
                  styles.totalCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.totalLabel, { color: colors.text }]}>Total</Text>
                <Text style={[styles.totalValue, { color: colors.accent }]}>{totalPrice}</Text>
              </View>

              <TouchableOpacity
                style={[styles.bookBtn, { backgroundColor: colors.accent }]}
                onPress={() => router.push("/order")}
              >
                <Text style={styles.bookBtnText}>Book Service</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={styles.historyHeader}>
                <Ionicons name="time-outline" size={16} color={colors.accent} />
                <Text style={[styles.historyHeaderText, { color: colors.accent }]}>
                  In Progress
                </Text>
              </View>

              <View
                style={[
                  styles.progressCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.progressTopRow}>
                    <Text style={[styles.progressShop, { color: colors.text }]}>
                      {IN_PROGRESS.shopName}
                    </Text>
                    <Text style={styles.progressBadge}>{IN_PROGRESS.status}</Text>
                  </View>

                  <Text style={[styles.progressDate, { color: colors.muted }]}>
                    {IN_PROGRESS.date}
                  </Text>
                  {IN_PROGRESS.services.map((service) => (
                    <Text
                      key={service}
                      style={[styles.progressService, { color: colors.serviceText }]}
                    >
                      - {service}
                    </Text>
                  ))}
                </View>

                <View
                  style={[
                    styles.qrWrap,
                    {
                      backgroundColor: isDarkMode ? "#191923" : "#F6F7FC",
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Ionicons name="qr-code-outline" size={46} color={colors.accent} />
                </View>
              </View>

              <Text style={[styles.pastOrdersTitle, { color: colors.text }]}>Past Orders</Text>

              {PAST_ORDERS.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.pastOrderCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View>
                    <Text style={[styles.pastOrderName, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.pastOrderDate, { color: colors.muted }]}>{item.date}</Text>
                    <Text style={[styles.pastOrderPrice, { color: colors.accent }]}>
                      {item.price}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.completedBadge}>Completed</Text>
                    <TouchableOpacity onPress={() => router.push("/order")}>
                      <Text style={[styles.reorderText, { color: colors.accent }]}>Re-order</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 122 }} />
        </RefreshableScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#101018",
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F9FAFE",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E7EAF3",
  },
  headerTextWrap: {
    flex: 1,
    marginHorizontal: 10,
  },
  modeToggle: {
    minWidth: 76,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 10,
  },
  modeToggleTrack: {
    width: 26,
    height: 15,
    borderRadius: 8,
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  modeToggleThumb: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
  },
  headerTitle: {
    color: "#F6F8FD",
    fontSize: 22,
    fontWeight: "800",
  },
  headerSubtitle: {
    marginTop: 1,
    color: "rgba(246,248,253,0.7)",
    fontSize: 12,
    fontWeight: "600",
  },
  tabsWrap: {
    marginTop: 2,
    marginBottom: 14,
    borderRadius: 14,
    backgroundColor: "#F0F3FA",
    borderWidth: 1,
    borderColor: "#E5E9F2",
    padding: 4,
    flexDirection: "row",
  },
  tabPill: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  tabText: {
    color: "#707786",
    fontSize: 13,
    fontWeight: "700",
  },
  orderCard: {
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAECF3",
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  orderIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: "#FFF1F2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  orderTextWrap: {
    flex: 1,
  },
  orderTitle: {
    color: "#171A24",
    fontSize: 15,
    fontWeight: "800",
  },
  orderDesc: {
    marginTop: 2,
    color: "#7A8091",
    fontSize: 12,
    fontWeight: "600",
  },
  orderPrice: {
    marginTop: 6,
    color: "#A23A2B",
    fontSize: 13,
    fontWeight: "800",
  },
  totalCard: {
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAECF3",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: {
    color: "#2B2F3D",
    fontSize: 15,
    fontWeight: "700",
  },
  totalValue: {
    color: "#E23744",
    fontSize: 16,
    fontWeight: "800",
  },
  bookBtn: {
    marginTop: 14,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#E23744",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#111326",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  bookBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 6,
  },
  historyHeaderText: {
    color: "#FB7F37",
    fontSize: 14,
    fontWeight: "800",
  },
  progressCard: {
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F1D4D7",
    padding: 14,
    flexDirection: "row",
    marginBottom: 16,
  },
  progressTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressShop: {
    color: "#191C28",
    fontSize: 15,
    fontWeight: "800",
  },
  progressBadge: {
    borderRadius: 10,
    backgroundColor: "#FFE8A3",
    color: "#7A5A16",
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: "700",
  },
  progressDate: {
    marginTop: 5,
    color: "#798093",
    fontSize: 12,
    fontWeight: "600",
  },
  progressService: {
    marginTop: 3,
    color: "#4C5367",
    fontSize: 12,
    fontWeight: "600",
  },
  qrWrap: {
    width: 78,
    height: 78,
    borderRadius: 14,
    backgroundColor: "#F6F7FC",
    borderWidth: 1,
    borderColor: "#ECEEF6",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  pastOrdersTitle: {
    marginBottom: 10,
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  pastOrderCard: {
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAECF3",
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  pastOrderName: {
    color: "#1B1F2B",
    fontSize: 14,
    fontWeight: "800",
  },
  pastOrderDate: {
    marginTop: 2,
    color: "#80879A",
    fontSize: 12,
    fontWeight: "600",
  },
  pastOrderPrice: {
    marginTop: 5,
    color: "#A23A2B",
    fontSize: 13,
    fontWeight: "800",
  },
  completedBadge: {
    borderRadius: 10,
    backgroundColor: "#D8F9E6",
    color: "#2F855A",
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 8,
  },
  reorderText: {
    color: "#E23744",
    fontSize: 12,
    fontWeight: "800",
  },
});