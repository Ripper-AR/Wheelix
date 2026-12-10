import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NavItem = {
  key: string;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  href: "/home" | "/services" | "/view" | "/cart" | "/profile";
  image?: number;
};

const items: NavItem[] = [
  { key: "home", label: "Home", icon: "home" as const, href: "/home" },
  { key: "services", label: "Services", icon: "grid-outline" as const, href: "/services" },
  { key: "wheel", label: "Wheel", href: "/view", image: require("../assets/home/Wheel-100.png") },
  { key: "orders", label: "Orders", icon: "receipt-outline" as const, href: "/cart" },
  { key: "profile", label: "Profile", icon: "person-outline" as const, href: "/profile" },
];

const hiddenRoutes = [
  "/",
  "/index",
  "/login",
  "/signup",
  "/forgotpass",
  "/get-started",
  "/onboarding",
];

export default function PersistentBottomNav({ hidden = false }: { hidden?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (
    hidden ||
    hiddenRoutes.includes(pathname) ||
    pathname.startsWith("/ShopUI") ||
    pathname.startsWith("/Admin")
  ) {
    return null;
  }

  const activeKey = pathname.startsWith("/services")
    ? "services"
    : pathname === "/home"
      ? "home"
      : pathname === "/view" || pathname === "/map"
        ? "wheel"
        : pathname === "/profile"
          ? "profile"
          : pathname === "/cart" || pathname === "/order"
            ? "orders"
            : null;

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, Platform.OS === "android" ? 10 : 8) + 8 }]}>
      <View style={styles.bar}>
        {items.map((item) => {
          const active = item.key === activeKey;
          if (item.image) {
            return (
              <Pressable
                key={item.key}
                style={styles.wheelButton}
                accessibilityRole="button"
                accessibilityLabel="Wheel"
                onPress={() => router.navigate(item.href)}
              >
                <Image source={item.image} style={styles.wheelImage} resizeMode="contain" />
              </Pressable>
            );
          }

          return (
            <Pressable
              key={item.key}
              style={styles.item}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => router.navigate(item.href)}
            >
              <Ionicons name={item.icon!} size={22} color={active ? "#A33622" : "#B8B8C0"} />
              <Text style={[styles.label, active && styles.activeLabel]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 1000,
    elevation: 20,
  },
  bar: {
    height: 72,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#393944",
    backgroundColor: "#20202B",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    shadowColor: "#111326",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  item: {
    width: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: "600",
    color: "#B8B8C0",
  },
  activeLabel: {
    color: "#A33622",
  },
  wheelButton: {
    width: 76,
    height: 76,
    marginTop: -24,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#25252D",
    backgroundColor: "#13131B",
  },
  wheelImage: {
    width: 85,
    height: 85,
  },
});
