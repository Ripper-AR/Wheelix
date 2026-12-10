

import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect, usePathname, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Alert,
  BackHandler,
  Dimensions,
  Easing,
  FlatList,
  Image,
  PanResponder,
  Platform, Pressable, SafeAreaView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";

import { Modal } from "react-native";
import { useFavorites } from "../context/FavoritesContext";
import { LinearGradient } from "expo-linear-gradient";
import RefreshableScrollView from "../components/RefreshableScrollView";
import { supabase } from "@/lib/supabase";


interface CardItem {
  id: string;
  branchId: string;
  serviceId: string;
  title: string;
  location: string;
  rating: number;
  image: any;
  imageUrl: string | null;
  discount?: string;
}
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

const LOCATIONS = ["Cairo, Egypt", "Giza, Egypt", "Alexandria, Egypt"];

const SERVICES = [
  { id: "1", title: "Car Wash", icon: "car-outline" },
  { id: "2", title: "Tires", icon: "disc-outline" },
  { id: "3", title: "Fix Glass", icon: "construct-outline" },
  { id: "4", title: "Stores", icon: "storefront-outline" },
];

function showFavoriteError(error: unknown) {
  Alert.alert(
    "Could not update favorite",
    error instanceof Error ? error.message : "Please try again.",
  );
}

const Home = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const [nearbyShops, setNearbyShops] = useState<CardItem[]>([]);
  const [shopsLoading, setShopsLoading] = useState(true);
  const [shopsError, setShopsError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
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
  const anim = useRef(new Animated.Value(0)).current;
  const lastBackPress = useRef(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [shopsResult, branchesResult, servicesResult] = await Promise.all([
          supabase.from("shops")
            .select("id,business_name,logo_url")
            .eq("status", "approved"),
          supabase.from("shop_branches")
            .select("id,shop_id,address")
            .eq("is_active", true),
          supabase.from("services")
            .select("id,shop_id,branch_id")
            .eq("is_active", true),
        ]);
        if (shopsResult.error) throw shopsResult.error;
        if (branchesResult.error) throw branchesResult.error;
        if (servicesResult.error) throw servicesResult.error;

        const branchesByShop = new Map<string, NonNullable<typeof branchesResult.data>>();
        for (const branch of branchesResult.data ?? []) {
          const branches = branchesByShop.get(branch.shop_id) ?? [];
          branches.push(branch);
          branchesByShop.set(branch.shop_id, branches);
        }
        const shops = (shopsResult.data ?? []).flatMap((shop, index) => {
          const branch = branchesByShop.get(shop.id)?.[0];
          if (!branch) return [];
          const service = (servicesResult.data ?? []).find((item) =>
            item.shop_id === shop.id && (!item.branch_id || item.branch_id === branch.id),
          );
          if (!service) return [];
          return [{
            id: shop.id,
            branchId: branch.id,
            serviceId: service.id,
            title: shop.business_name,
            location: branch.address,
            rating: 0,
            image: [require("../assets/home/1.jpg"), require("../assets/home/2.jpg"), require("../assets/home/3.jpg"), require("../assets/home/4.jpg")][index % 4],
            imageUrl: shop.logo_url,
          }];
        });
        if (active) {
          setNearbyShops(shops);
          setShopsError(null);
        }
      } catch (error) {
        if (active) setShopsError(error instanceof Error ? error.message : "Could not load shops.");
      } finally {
        if (active) setShopsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.timing(anim, {
      toValue: 1,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const closeDrawer = useCallback(() => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setDrawerOpen(false));
  }, [anim]);

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== "android") return;

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (drawerOpen) {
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
  }, [closeDrawer, drawerOpen]));

  const drawerSwipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !drawerOpen &&
        gesture.dx > 8 &&
        Math.abs(gesture.dy) < 60,
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > 32 && Math.abs(gesture.dy) < 70) openDrawer();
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

  const [showLocationModal, setShowLocationModal] = useState(false);

  const bottomTranslate = useRef(new Animated.Value(0)).current; // 0 visible, >0 hidden
  const prevScrollY = useRef(0);
  const hideThreshold = 6; // px delta to trigger hide/show

  const hideAmount = BOTTOM_BAR_HEIGHT + BOTTOM_BAR_BOTTOM + 8;

  const handleScroll = (y: number) => {
    const dy = y - prevScrollY.current;
    // scroll down -> hide
    if (dy > hideThreshold) {
      Animated.timing(bottomTranslate, {
        toValue: hideAmount,
        duration: 180,
        useNativeDriver: true,
      }).start();
    } else if (dy < -hideThreshold) {
      // scroll up -> show
      Animated.timing(bottomTranslate, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    }
    prevScrollY.current = y;
  };



  const renderCard = (item: CardItem) => {
    const isFav = isFavorite(item.id);

    const favItem = {
      id: item.id,
      name: item.title,      // ✅ convert title → name
      location: item.location,
      rating: item.rating,
      image: item.image,
      imageUrl: item.imageUrl,
      branchId: item.branchId,
      serviceId: item.serviceId,
    };
    // const isFav = favorites[item.id] === true;

    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {/* Card Image */}
        <Image source={item.imageUrl ? { uri: item.imageUrl } : item.image} style={styles.cardImage} />

        {/* Favorite Icon */}
        <TouchableOpacity
          onPress={() =>
            isFav
              ? void removeFavorite(item.id).catch(showFavoriteError)
              : void addFavorite(favItem).catch(showFavoriteError)
          }
          style={styles.favoriteIcon}
          // onPress={() => toggleFavorite(item.id)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={(isFav ? "heart" : "heart-outline") as keyof typeof Ionicons.glyphMap}
            size={20}
            color={isFav ? "#A33622" : "#fff"}
          />
        </TouchableOpacity>

        {/* Discount Badge */}
        {item.discount && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{item.discount}</Text>
          </View>
        )}

        {/* Card Content */}
        <View style={styles.cardContent}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>

          <View style={styles.cardLocationRow}>
            <Ionicons name="location-outline" size={14} color={colors.muted} />
            <Text style={[styles.cardLocation, { color: colors.muted }]}>{item.location}</Text>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color="#F5A623" />
              <Text style={[styles.ratingText, { color: colors.text }]}>{item.rating > 0 ? item.rating.toFixed(1) : "New"}</Text>
            </View>

              <TouchableOpacity
                style={styles.viewButton}
                onPress={() => router.push({
                  pathname: "/view",
                  params: { shopId: item.id, branchId: item.branchId, serviceId: item.serviceId },
                })}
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
      <View style={{
        flex: 1,
        paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
      }}
        {...drawerSwipeResponder.panHandlers}
      >
        {/* LOCATION MODAL */}
        <Modal
          transparent
          visible={showLocationModal}
          animationType="fade" // optional for smooth appearance
          onRequestClose={() => setShowLocationModal(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowLocationModal(false)}
          >
            <View style={[styles.modalContent, { backgroundColor: colors.modal, borderColor: colors.border }]}>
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
        <RefreshableScrollView contentContainerStyle={[styles.content, { paddingBottom: BOTTOM_BAR_TOTAL_SPACE }]}
          onScroll={({ nativeEvent }) => handleScroll(nativeEvent.contentOffset.y)}
          scrollEventThrottle={16}>



          <View style={styles.vi} >

            {/* HEADER */}
            <View style={styles.header}>
              <TouchableOpacity
                onPress={openDrawer}
                accessibilityRole="button"
                accessibilityLabel="Open navigation sidebar"
                hitSlop={8}
                activeOpacity={0.75}
              >
                <Image source={require("../assets/home/6.jpg")} style={styles.avatar} />
              </TouchableOpacity>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Home</Text>
              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  style={[styles.headerIconButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Ionicons name="notifications-outline" size={21} color="#A33622" />
                </Pressable>
                <Pressable
                  accessibilityRole="switch"
                  accessibilityLabel={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
                  accessibilityState={{ checked: isDarkMode }}
                  onPress={() => setIsDarkMode((current) => !current)}
                  style={[styles.modeToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Ionicons name={isDarkMode ? "moon" : "sunny-outline"} size={18} color="#A33622" />
                  <View style={[styles.modeToggleTrack, { backgroundColor: isDarkMode ? "#A33622" : "#D9D4D0" }]}>
                    <View style={[styles.modeToggleThumb, { alignSelf: isDarkMode ? "flex-end" : "flex-start" }]} />
                  </View>
                </Pressable>
              </View>
            </View>

           

            <Pressable
              style={[styles.locationBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => setShowLocationModal(true)}
            >
              <View>
                <Text style={[styles.locationLabel, { color: colors.muted }]}>Select location</Text>
                <Text style={styles.locationText}>{location}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#A33622" />
            </Pressable>
            {/* SERVICES */}
            <View style={styles.servicesRow}>
              {SERVICES.map((item, index) => (
                <AnimatedHomeItem key={item.id} delay={index * 55}>
                  <View style={[styles.serviceItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Ionicons name={item.icon as any} size={22} color="#A33622" />
                    <Text style={[styles.serviceText, { color: colors.serviceText }]}>{item.title}</Text>
                  </View>
                </AnimatedHomeItem>
              ))}
            </View>

          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Nearby approved shops</Text>
          {shopsError ? <Text style={{ color: "#C94141", marginBottom: 10 }}>{shopsError}</Text> : null}
          <FlatList
            data={nearbyShops}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={({ item, index }) => <AnimatedHomeItem delay={index * 55}>{renderCard(item)}</AnimatedHomeItem>}
            keyExtractor={(i) => i.id}
            ListEmptyComponent={
              <Text style={{ color: colors.muted, paddingVertical: 18 }}>
                {shopsLoading ? "Loading available shops…" : "No approved shops with active services yet."}
              </Text>
            }
          />

        </RefreshableScrollView>

        {/* OVERLAY */}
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

        {/* SIDEBAR */}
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
                source={require("../assets/home/6.jpg")}
                style={styles.drawerAvatar}
              />
              <Text style={styles.drawerName}>Ahmed{"\n"}Mohamed</Text>

              <View style={styles.drawerRow}>
                <View style={{ flexDirection: "row", marginBottom: 25 }}>
                  <Pressable
                    onPress={() => {
                      if (pathname === "/home") {
                        router.replace("/home"); // 🔁 reload
                      } else {
                        router.push("/home"); // ➡️ navigate
                      }
                    }}
                    style={{ flexDirection: "row", marginBottom: 0 }}
                  >
                    <Ionicons name="home-outline" size={20} color="#fff" />
                  <Text style={styles.drawerRowText}>Home</Text>
                  </Pressable>
                </View>

                <View style={{ flexDirection: "row", marginBottom: 25, }}>
                  <Ionicons name="cart-outline" size={20} color="#ffffff" />
                  <Link href={"./cart"} asChild>
                    <Text style={styles.drawerRowText}>Orders</Text>
                  </Link>
                </View>

                <View style={{ flexDirection: "row", marginBottom: 25, }}>
                  <Ionicons name="notifications-outline" size={20} color="#fff" />
                  <Link href={"./home"} asChild>
                    <Text style={styles.drawerRowText}>Notifications</Text>
                  </Link>
                </View>

                <View style={{ flexDirection: "row", marginBottom: 25, }}>
                  <Ionicons name="heart-outline" size={20} color="#fff" />
                  <Link href={"./favourite"} asChild>
                    <Text style={styles.drawerRowText}>Favourite</Text>
                  </Link>
                </View>
                <View style={{ flexDirection: "row", marginBottom: 25, }}>
                  <Ionicons name="person-outline" size={20} color="#fff" />
                  <Link href={"./profile"} asChild>
                    <Text style={styles.drawerRowText}>Profile</Text>
                  </Link>
                </View>


              </View>

            </View>



            <View style={styles.settingRow}>
              <Ionicons name="settings-outline" size={20} color="#fff" />
              <Link href={"./home"} asChild>
                <Text style={styles.logoutText}>Settings</Text>
              </Link>
            </View>
            <View style={styles.logoutRow}>
              <Ionicons name="log-out-outline" size={20} color="#fff" />
              <Link href={"./home"} asChild>
                <Text style={styles.logoutText}>Logout</Text>
              </Link>
            </View>
          </View>


        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

export default Home;




// /* =================NEW SIMPLE BOTTOM NAV ================= */
// const SimpleBottomNav = ({ isDarkMode }: { isDarkMode: boolean }) => {
//   const inactiveColor = isDarkMode ? "#B8B8C0" : "#77717A";
//   return (
//     <View style={[styles.bottomBar, { backgroundColor: isDarkMode ? "#20202B" : "#FFFFFF", borderColor: isDarkMode ? "#393944" : "#F0E8E3" }]}>
//       <Link href={"./home"} style={styles.LinkBottom}>
//         <NavItem icon="home" label="Home" active labelMargin={2} inactiveColor={inactiveColor} />
//       </Link>
//       <Link href={"./cart"} style={styles.LinkBottom}>
//         <NavItem icon="cart-outline" label="Orders" labelMargin={2} inactiveColor={inactiveColor} />
//       </Link>
//       {/* <NavItem icon="add-circle" label="Add" big /> */}
//       <NavItem
//         image={require("../assets/home/Wheel-100.png")}
//         label="Orders" big
//         hideLabel={true}
//         labelMargin={2}
//         offsetY={-18}   // move up
//         offsetX={2}
//         inactiveColor={inactiveColor}
//       />
//       <Link href={"./favourite"} style={styles.LinkBottom}>
//         <NavItem icon="heart-outline" label="Favorite" labelMargin={2} inactiveColor={inactiveColor} />
//       </Link>
//       <Link href={"./profile"} style={styles.LinkBottom}>
//         <NavItem icon="person-outline" label="Profile" labelMargin={2} inactiveColor={inactiveColor} />
//       </Link>
//     </View>
//   );
// };

/* ================= STYLES ================= */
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
  vi: {
    flex: 1,
    paddingHorizontal: 10,

  },
  headerTitle: { position: "absolute", left: 0, right: 0, textAlign: "center", fontSize: 18, fontWeight: "700", color: "#F7F8FC" },
  avatar: { width: 60, height: 60, borderRadius: 25 },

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

  servicesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },

  serviceItem: {
    width: 70,
    height: 70,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E8E3",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,

  },

  serviceText: { fontSize: 11, marginTop: 4, color: "#555" },

  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#F7F8FC", marginBottom: 12, paddingHorizontal: 10, },

  card: {
    width: Math.min(260, width * 0.7),
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E8E3",
    borderRadius: 20,
    marginRight: 18,
    overflow: "hidden",
    elevation: 4,
    marginBottom: 10,


  },

  cardImage: { width: "100%", height: 120, borderRadius: 10 },
  favoriteIcon: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    // backgroundColor: "rgba(0,0,0,0.35)",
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

  cardLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },

  cardLocation: { fontSize: 12, color: "#777", marginLeft: 4 },

  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  ratingRow: { flexDirection: "row", alignItems: "center" },
  ratingText: { fontSize: 12, marginLeft: 4 },

  viewButton: {
    backgroundColor: "#A33622",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  viewButtonText: { color: "#FFF8F2", fontSize: 12, fontWeight: "700" },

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

  drawerInner: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 40,
    paddingBottom: 34,
  },

  drawerHeader: { marginBottom: 30 },
  drawerAvatar: { width: 70, height: 70, borderRadius: 35 },
  drawerName: { color: "#fff", fontWeight: "800", marginTop: 12, fontSize: 20, marginBottom: 25, },

  drawerRow: { flexDirection: "column", alignItems: "flex-start", marginVertical: 14 },
  drawerRowText: { color: "#fff", marginLeft: 14, fontSize: 18 },

  logoutRow: {
    position: "absolute",
    left: 22,
    bottom: "11%",
    flexDirection: "row",
    alignItems: "center",
  },
  settingRow: {
    position: "absolute",
    left: 22,
    bottom: "15%",
    flexDirection: "row",
    alignItems: "center",
  },

  logoutText: { color: "#fff", marginLeft: 12, fontSize: 18 },

  bottomBar: {
    position: "absolute",
    bottom: 25,
    left: 25,
    right: 25,
    height: 70,
    borderRadius: 50,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderTopWidth: 0,
    borderTopColor: "#eee",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    zIndex: 50,
    elevation: 5,
  },
  cartBottomNavWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 18,
  },
  cartBottomNav: {
    height: 72,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    shadowColor: "#111326",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  cartNavItem: {
    width: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  cartNavLabel: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: "600",
  },
  cartCenterWheelWrap: {
    width: 76,
    height: 76,
    marginTop: -24,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
  },
  cartCenterWheel: {
    width: 85,
    height: 85,
  },
  LinkBottom: {
    margin: 18,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  navLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  navImage: {
    width: 24,
    height: 24,
  },

  navImageBig: {
    width: 90,
    height: 90,
    bottom: 20,
  },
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
  modalText: {
    fontSize: 16,
    color: "#333",
    paddingVertical: 8,
  },
});



