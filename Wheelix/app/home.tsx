import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  FlatList,
  Image,
  Modal,
  StatusBar as NativeStatusBar,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import RefreshableScrollView from "../components/RefreshableScrollView";
import { useFavorites } from "../context/FavoritesContext";
import {
  ApprovedShop,
  CategoryRecord,
  fetchActiveCategories,
  fetchApprovedShops,
  getShopImageSource,
} from "../lib/marketplace";
import { supabase } from "../lib/supabase";

const { width } = Dimensions.get("screen");
const DRAWER_WIDTH = width * 0.7;
const BOTTOM_BAR_HEIGHT = 70;
const BOTTOM_BAR_BOTTOM = 30;
const BOTTOM_BAR_TOTAL_SPACE = BOTTOM_BAR_HEIGHT + BOTTOM_BAR_BOTTOM + 16;

function AnimatedHomeItem({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 360,
      delay,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

const LOCATIONS = ["All Locations", "Cairo", "Giza", "Alexandria"];

const Home = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [shops, setShops] = useState<ApprovedShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [userName, setUserName] = useState("Wheelix Driver");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const colors = isDarkMode
    ? {
        background: ["#13131B", "#191923", "#25252D"] as [string, string, string],
        surface: "#20202B",
        border: "#393944",
        text: "#F7F8FC",
        muted: "#AAAAB4",
        serviceText: "#D0D0D8",
        modal: "#20202B",
      }
    : {
        background: ["#FFFFFF", "#FAF6F3", "#F3F4F8"] as [string, string, string],
        surface: "#FFFFFF",
        border: "#F0E8E3",
        text: "#13131B",
        muted: "#786A63",
        serviceText: "#55515A",
        modal: "#FFFFFF",
      };

  const [location, setLocation] = useState(LOCATIONS[0]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerOpenRef = useRef(false);
  drawerOpenRef.current = drawerOpen;

  const anim = useRef(new Animated.Value(0)).current;
  const lastBackPress = useRef(0);
  const [showLocationModal, setShowLocationModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [cats, approved, sessionRes] = await Promise.all([
        fetchActiveCategories(),
        fetchApprovedShops(),
        supabase.auth.getSession(),
      ]);
      setCategories(cats);
      setShops(approved);

      const userId = sessionRes.data.session?.user.id;
      if (userId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name, avatar_url")
          .eq("id", userId)
          .maybeSingle();
        if (profile) {
          const name = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
          if (name) setUserName(name);
          setAvatarUrl(profile.avatar_url ?? null);
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load shops and services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const filteredShops = useMemo(() => {
    if (location === "All Locations") return shops;
    const needle = location.toLowerCase();
    return shops.filter((s) =>
      s.branches.some((b) => `${b.name} ${b.address}`.toLowerCase().includes(needle))
    );
  }, [shops, location]);

  const topRatedShops = useMemo(
    () => [...filteredShops].sort((a, b) => b.rating_avg - a.rating_avg),
    [filteredShops]
  );

  const nearbyOrRecentShops = useMemo(() => [...filteredShops].reverse(), [filteredShops]);

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    Animated.timing(anim, {
      toValue: 1,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim]);

  const closeDrawer = useCallback(() => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setDrawerOpen(false));
  }, [anim]);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;

      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        if (drawerOpenRef.current) {
          closeDrawer();
          return true;
        }

        const now = Date.now();
        if (now - lastBackPress.current < 2000) {
          BackHandler.exitApp();
          return true;
        }

        lastBackPress.current = now;
        ToastAndroid.show("Press back again to exit", ToastAndroid.SHORT);
        return true;
      });

      return () => subscription.remove();
    }, [closeDrawer])
  );

  const drawerSwipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !drawerOpenRef.current && gesture.dx > 8 && Math.abs(gesture.dy) < 60,
      onPanResponderRelease: (_, gesture) => {
        if (!drawerOpenRef.current && gesture.dx > 32 && Math.abs(gesture.dy) < 70) {
          openDrawer();
        }
      },
    })
  ).current;

  const drawerTranslate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-DRAWER_WIDTH, 0],
  });

  const overlayOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.35],
  });

  const renderCard = (shop: ApprovedShop, index: number) => {
    const primaryBranch = shop.branches[0];
    const branchId = primaryBranch?.id ?? shop.id;
    const branchLabel = primaryBranch?.address || primaryBranch?.name || "Cairo, Egypt";
    const image = getShopImageSource(shop.photos[0]?.url ?? shop.logo_url, index);
    const isFav = isFavorite(branchId);

    const favItem = {
      id: branchId,
      shopId: shop.id,
      name: shop.name,
      location: branchLabel,
      rating: shop.rating_avg || 5.0,
      image,
    };

    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Image source={image} style={styles.cardImage} />

        <TouchableOpacity
          onPress={() => (isFav ? void removeFavorite(branchId) : void addFavorite(favItem))}
          style={styles.favoriteIcon}
          activeOpacity={0.7}
        >
          <Ionicons
            name={isFav ? "heart" : "heart-outline"}
            size={20}
            color={isFav ? "#A33622" : "#fff"}
          />
        </TouchableOpacity>

        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>{shop.services.length} services</Text>
        </View>

        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
            {shop.name}
          </Text>

          <View style={styles.cardLocationRow}>
            <Ionicons name="location-outline" size={14} color={colors.muted} />
            <Text style={[styles.cardLocation, { color: colors.muted }]} numberOfLines={1}>
              {branchLabel}
            </Text>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color="#F5A623" />
              <Text style={[styles.ratingText, { color: colors.text }]}>
                {(shop.rating_avg || 5.0).toFixed(1)}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.viewButton}
              onPress={() =>
                router.push({
                  pathname: "/view",
                  params: { shopId: shop.id, branchId },
                })
              }
            >
              <Text style={styles.viewButtonText}>View</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: isDarkMode ? "#13131B" : "#FFFFFF" }}>
      <LinearGradient colors={colors.background} style={StyleSheet.absoluteFill} />
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
        }}
        {...drawerSwipeResponder.panHandlers}
      >
        <Modal
          transparent
          visible={showLocationModal}
          animationType="fade"
          onRequestClose={() => setShowLocationModal(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowLocationModal(false)}>
            <View
              style={[
                styles.modalContent,
                { backgroundColor: colors.modal, borderColor: colors.border },
              ]}
            >
              {LOCATIONS.map((l) => (
                <Pressable
                  key={l}
                  onPress={() => {
                    setLocation(l);
                    setShowLocationModal(false);
                  }}
                >
                  <Text style={[styles.modalText, { color: colors.text }]}>{l}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>

        <RefreshableScrollView
          contentContainerStyle={[styles.content, { paddingBottom: BOTTOM_BAR_TOTAL_SPACE }]}
          onRefreshComplete={() => {
            void loadData();
          }}
        >
          <View style={styles.vi}>
            <View style={styles.header}>
              <TouchableOpacity
                onPress={openDrawer}
                accessibilityRole="button"
                accessibilityLabel="Open navigation sidebar"
                hitSlop={8}
                activeOpacity={0.75}
              >
                <Image
                  source={avatarUrl ? { uri: avatarUrl } : require("../assets/home/6.jpg")}
                  style={styles.avatar}
                />
              </TouchableOpacity>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Home</Text>
              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Map"
                  onPress={() => router.push("/map")}
                  style={[
                    styles.headerIconButton,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="map-outline" size={20} color="#A33622" />
                </Pressable>
                <Pressable
                  accessibilityRole="switch"
                  accessibilityLabel={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
                  accessibilityState={{ checked: isDarkMode }}
                  onPress={() => setIsDarkMode((current) => !current)}
                  style={[
                    styles.modeToggle,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons
                    name={isDarkMode ? "moon" : "sunny-outline"}
                    size={18}
                    color="#A33622"
                  />
                  <View
                    style={[
                      styles.modeToggleTrack,
                      { backgroundColor: isDarkMode ? "#A33622" : "#D9D4D0" },
                    ]}
                  >
                    <View
                      style={[
                        styles.modeToggleThumb,
                        { alignSelf: isDarkMode ? "flex-end" : "flex-start" },
                      ]}
                    />
                  </View>
                </Pressable>
              </View>
            </View>

            <Pressable
              style={[
                styles.locationBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => setShowLocationModal(true)}
            >
              <View>
                <Text style={[styles.locationLabel, { color: colors.muted }]}>Filter location</Text>
                <Text style={styles.locationText}>{location}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#A33622" />
            </Pressable>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.servicesScroll}
            >
              {categories.map((cat, index) => (
                <AnimatedHomeItem key={cat.id} delay={index * 55}>
                  <TouchableOpacity
                    style={[
                      styles.serviceItem,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: "/services",
                        params: { categoryId: cat.id, categoryName: cat.name },
                      })
                    }
                  >
                    <Text style={styles.serviceEmoji}>{cat.icon || "🔧"}</Text>
                    <Text
                      style={[styles.serviceText, { color: colors.serviceText }]}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                </AnimatedHomeItem>
              ))}
            </ScrollView>
          </View>

          {loading ? (
            <View style={{ paddingVertical: 32, alignItems: "center" }}>
              <ActivityIndicator color="#A33622" />
            </View>
          ) : loadError ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Could not load shops</Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>{loadError}</Text>
              <TouchableOpacity style={styles.viewButton} onPress={() => void loadData()}>
                <Text style={styles.viewButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : filteredShops.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No approved shops yet</Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>
                Approved shops with active services in {location} will appear here.
              </Text>
            </View>
          ) : (
            <>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Rated</Text>
              <FlatList
                data={topRatedShops}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 10 }}
                renderItem={({ item, index }) => (
                  <AnimatedHomeItem delay={index * 55}>{renderCard(item, index)}</AnimatedHomeItem>
                )}
                keyExtractor={(i) => i.id}
              />

              <Text style={[styles.sectionTitle, { marginTop: 18, color: colors.text }]}>
                Approved Shops
              </Text>
              <FlatList
                data={nearbyOrRecentShops}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 10 }}
                renderItem={({ item, index }) => (
                  <AnimatedHomeItem delay={index * 55}>{renderCard(item, index + 2)}</AnimatedHomeItem>
                )}
                keyExtractor={(i) => `approved-${i.id}`}
              />
            </>
          )}
        </RefreshableScrollView>

        {drawerOpen && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: "#000",
                opacity: overlayOpacity,
                zIndex: 900,
                elevation: 29,
              },
            ]}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
          </Animated.View>
        )}

        <Animated.View
          pointerEvents={drawerOpen ? "auto" : "none"}
          style={[
            styles.drawer,
            { backgroundColor: isDarkMode ? "#812919" : "#913622" },
            { transform: [{ translateX: drawerTranslate }] },
          ]}
        >
          <View style={styles.drawerInner}>
            <View style={styles.drawerHeader}>
              <Image
                source={avatarUrl ? { uri: avatarUrl } : require("../assets/home/6.jpg")}
                style={styles.drawerAvatar}
              />
              <Text style={styles.drawerName}>{userName}</Text>

              <View style={styles.drawerRow}>
                <Pressable
                  onPress={() => {
                    closeDrawer();
                    if (pathname !== "/home") router.push("/home");
                  }}
                  style={styles.drawerLink}
                >
                  <Ionicons name="home-outline" size={20} color="#fff" />
                  <Text style={styles.drawerRowText}>Home</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    closeDrawer();
                    router.push("/cart");
                  }}
                  style={styles.drawerLink}
                >
                  <Ionicons name="cart-outline" size={20} color="#ffffff" />
                  <Text style={styles.drawerRowText}>Orders</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    closeDrawer();
                    router.push("/map");
                  }}
                  style={styles.drawerLink}
                >
                  <Ionicons name="map-outline" size={20} color="#fff" />
                  <Text style={styles.drawerRowText}>Shops Map</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    closeDrawer();
                    router.push("/favourite");
                  }}
                  style={styles.drawerLink}
                >
                  <Ionicons name="heart-outline" size={20} color="#fff" />
                  <Text style={styles.drawerRowText}>Favorites</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    closeDrawer();
                    router.push("/profile");
                  }}
                  style={styles.drawerLink}
                >
                  <Ionicons name="person-outline" size={20} color="#fff" />
                  <Text style={styles.drawerRowText}>Profile</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    closeDrawer();
                    router.push("/ShopUI/loginShop");
                  }}
                  style={styles.drawerLink}
                >
                  <Ionicons name="storefront-outline" size={20} color="#fff" />
                  <Text style={styles.drawerRowText}>Shop Portal</Text>
                </Pressable>
              </View>
            </View>

            <Pressable
              style={styles.logoutRow}
              onPress={async () => {
                closeDrawer();
                await supabase.auth.signOut();
                router.replace("/login");
              }}
            >
              <Ionicons name="log-out-outline" size={20} color="#fff" />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 5,
    paddingTop: Platform.OS === "android" ? 12 : 6,
    paddingBottom: 80,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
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
  vi: { flex: 1, paddingHorizontal: 10 },
  headerTitle: {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
    color: "#F7F8FC",
  },
  avatar: { width: 52, height: 52, borderRadius: 22 },
  locationBox: {
    elevation: 4,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E8E3",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  locationLabel: { fontSize: 12, color: "#786A63" },
  locationText: { fontSize: 14, color: "#A33622", fontWeight: "600" },
  servicesScroll: {
    gap: 10,
    paddingBottom: 22,
  },
  serviceItem: {
    minWidth: 84,
    paddingHorizontal: 12,
    height: 72,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E8E3",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
  },
  serviceEmoji: { fontSize: 22 },
  serviceText: { fontSize: 11, marginTop: 4, color: "#555", fontWeight: "600" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F7F8FC",
    marginBottom: 12,
    paddingHorizontal: 10,
  },
  card: {
    width: Math.min(260, width * 0.7),
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E8E3",
    borderRadius: 20,
    marginRight: 16,
    overflow: "hidden",
    elevation: 4,
    marginBottom: 10,
  },
  cardImage: { width: "100%", height: 120 },
  favoriteIcon: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  discountBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "#A33622",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  discountText: { color: "#fff", fontSize: 10, fontWeight: "600" },
  cardContent: { padding: 12 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  cardLocationRow: { flexDirection: "row", alignItems: "center", marginBottom: 8, marginTop: 2 },
  cardLocation: { fontSize: 12, color: "#777", marginLeft: 4, flex: 1 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ratingRow: { flexDirection: "row", alignItems: "center" },
  ratingText: { fontSize: 12, marginLeft: 4 },
  viewButton: {
    backgroundColor: "#A33622",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  viewButtonText: { color: "#FFF8F2", fontSize: 12, fontWeight: "700" },
  emptyCard: {
    marginHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700" },
  emptySub: { fontSize: 13, textAlign: "center" },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: DRAWER_WIDTH,
    backgroundColor: "#812919",
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    zIndex: 999,
    elevation: 30,
  },
  drawerInner: { flex: 1, paddingHorizontal: 22, paddingTop: 40, paddingBottom: 34 },
  drawerHeader: { marginBottom: 30 },
  drawerAvatar: { width: 70, height: 70, borderRadius: 35 },
  drawerName: { color: "#fff", fontWeight: "800", marginTop: 12, fontSize: 20, marginBottom: 25 },
  drawerRow: { flexDirection: "column", alignItems: "flex-start", marginVertical: 14 },
  drawerLink: { flexDirection: "row", alignItems: "center", marginBottom: 22 },
  drawerRowText: { color: "#fff", marginLeft: 14, fontSize: 17 },
  logoutRow: { position: "absolute", left: 22, bottom: "11%", flexDirection: "row", alignItems: "center" },
  logoutText: { color: "#fff", marginLeft: 12, fontSize: 18 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },
  modalContent: {
    backgroundColor: "#fff",
    width: "80%",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalText: { fontSize: 16, color: "#333", paddingVertical: 8 },
});