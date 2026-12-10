import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { supabase } from "@/lib/supabase";

type ServiceCategory = {
  id: string;
  title: string;
  description: string;
  provider: string;
  rating: string;
  distance: string;
  image: number;
  route: string;
  tint: string;
};

type SortOption = "default" | "ratingDesc" | "ratingAsc";

const CATEGORY_ROUTES: Record<string, string> = {
  cleaning: "/services/cleaningservice",
  tires: "/services/tires",
  glass: "/services/glass",
  painting: "/services/painting",
  electrical: "/services/2sh7nly",
};
const CATEGORY_IMAGES = [
  require("../assets/home/1.jpg"),
  require("../assets/home/2.jpg"),
  require("../assets/home/3.jpg"),
  require("../assets/home/4.jpg"),
];

const { width } = Dimensions.get("window");
const GRID_CARD_WIDTH = (width - 52) / 2;

function AnimatedServiceCard({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: object }) {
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
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export default function ServicesPage() {
  const router = useRouter();
  const [serviceCategories, setServiceCategories] = useState<ServiceCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isListView, setIsListView] = useState(false);
  const [search, setSearch] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("default");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pageVersion, setPageVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void supabase
      .from("service_categories")
      .select("id,slug,name,description")
      .eq("is_visible", true)
      .order("sort_order")
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setCategoriesError(error.message);
          setServiceCategories([]);
        } else {
          setCategoriesError(null);
          setServiceCategories((data ?? []).map((category, index) => ({
            id: category.id,
            title: category.name,
            description: category.description || `Browse approved ${category.name.toLowerCase()} services.`,
            provider: category.name,
            rating: "New",
            distance: "Browse",
            image: CATEGORY_IMAGES[index % CATEGORY_IMAGES.length],
            route: CATEGORY_ROUTES[category.slug] ?? "/services/ServiceDirectory",
            tint: "#A33622",
          })));
        }
        setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshPage = () => {
    setRefreshing(true);
    setSearch("");
    setIsListView(false);
    setTimeout(() => {
      setPageVersion((version) => version + 1);
      setRefreshing(false);
    }, 900);
  };

  const colors = isDarkMode
    ? { background: ["#13131B", "#191923", "#25252D"] as [string, string, string], surface: "#20202B", border: "#393944", text: "#F7F8FC", muted: "#AAAAB4", accent: "#A33622", inactive: "#B8B8C0" }
    : { background: ["#FFFFFF", "#FAF6F3", "#F3F4F8"] as [string, string, string], surface: "#FFFFFF", border: "#F0E8E3", text: "#13131B", muted: "#786A63", accent: "#A33622", inactive: "#77717A" };

  const filteredServices = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return serviceCategories;
    return serviceCategories.filter((service) =>
      `${service.title} ${service.description} ${service.provider}`.toLowerCase().includes(query)
    );
  }, [search, serviceCategories]);

  const sortedServices = useMemo(() => {
    if (sortOption === "default") return filteredServices;
    return [...filteredServices].sort((left, right) => {
      const difference = Number(left.rating) - Number(right.rating);
      return sortOption === "ratingDesc" ? -difference : difference;
    });
  }, [filteredServices, sortOption]);

  const sortLabel = sortOption === "ratingDesc" ? "Rating ↓" : sortOption === "ratingAsc" ? "Rating ↑" : "Sort";

  const openService = (service: ServiceCategory) => {
    if (service.route === "/services/ServiceDirectory") {
      router.push({
        pathname: "/services/ServiceDirectory",
        params: { title: service.title, subtitle: service.description },
      });
      return;
    }
    router.push(service.route as any);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={colors.background} style={StyleSheet.absoluteFill} />
      <StatusBar style={isDarkMode ? "light" : "dark"} />

      <View key={pageVersion} style={styles.page}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { flexGrow: 1 }]}
          alwaysBounceVertical
          bounces
          overScrollMode="always"
          nestedScrollEnabled
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshPage} tintColor="#D46A51" colors={["#D46A51"]} progressBackgroundColor={isDarkMode ? "#20202B" : "#FFFFFF"} size="large" progressViewOffset={Platform.OS === "android" ? 18 : 0} />}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={StyleSheet.flatten([styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }])}
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={21} color={colors.text} />
            </TouchableOpacity>

            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: colors.text }]}>Services</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>Find the right care for your car</Text>
            </View>

            <TouchableOpacity
              style={StyleSheet.flatten([styles.modeToggle, { backgroundColor: colors.surface, borderColor: colors.border }])}
              onPress={() => setIsDarkMode((current) => !current)}
              accessibilityRole="switch"
              accessibilityLabel={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
              accessibilityState={{ checked: isDarkMode }}
            >
              <Ionicons name={isDarkMode ? "moon" : "sunny-outline"} size={18} color={colors.accent} />
              <View style={[styles.toggleTrack, { backgroundColor: isDarkMode ? colors.accent : "#D9D4D0" }]}>
                <View style={[styles.toggleThumb, { alignSelf: isDarkMode ? "flex-end" : "flex-start" }]} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="search-outline" size={19} color={colors.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search services"
              placeholderTextColor={colors.muted}
              style={[styles.searchInput, { color: colors.text }]}
              returnKeyType="search"
              accessibilityLabel="Search services"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            )}
          </View>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>All services</Text>
              <Text style={[styles.resultCount, { color: colors.muted }]}>{sortedServices.length} services available</Text>
            </View>
            <View style={styles.sectionActions}>
              <View style={styles.sortControlWrap}>
                <TouchableOpacity
                  style={[
                    styles.sortButton,
                    {
                      backgroundColor: sortOption === "default" ? colors.surface : colors.accent,
                      borderColor: sortOption === "default" ? colors.border : colors.accent,
                    },
                  ]}
                  onPress={() => setShowSortMenu((visible) => !visible)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose service sort order"
                  accessibilityState={{ expanded: showSortMenu }}
                >
                  <Ionicons name="swap-vertical" size={16} color={sortOption === "default" ? colors.accent : "#FFFFFF"} />
                  <Text style={[styles.sortButtonText, { color: sortOption === "default" ? colors.text : "#FFFFFF" }]}>{sortLabel}</Text>
                  <Ionicons name={showSortMenu ? "chevron-up" : "chevron-down"} size={13} color={sortOption === "default" ? colors.muted : "#FFFFFF"} />
                </TouchableOpacity>
                {showSortMenu && (
                  <View style={[styles.sortMenu, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.sortMenuTitle, { color: colors.muted }]}>SORT SERVICES BY</Text>
                    {([
                      ["default", "Default order", "list-outline"],
                      ["ratingDesc", "Rating: high to low", "arrow-down"],
                      ["ratingAsc", "Rating: low to high", "arrow-up"],
                    ] as [SortOption, string, keyof typeof Ionicons.glyphMap][]).map(([option, label, icon]) => (
                      <TouchableOpacity
                        key={option}
                        style={[styles.sortOption, sortOption === option && { backgroundColor: isDarkMode ? "#302124" : "#FAF0ED" }]}
                        onPress={() => {
                          setSortOption(option);
                          setShowSortMenu(false);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: sortOption === option }}
                      >
                        <Ionicons name={icon} size={16} color={sortOption === option ? colors.accent : colors.muted} />
                        <Text style={[styles.sortOptionText, { color: sortOption === option ? colors.accent : colors.text }]}>
                          {label}
                        </Text>
                        {sortOption === option && <Ionicons name="checkmark-circle" size={17} color={colors.accent} />}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
              <View style={[styles.viewSwitch, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.viewButton, !isListView && { backgroundColor: colors.accent }]}
                  onPress={() => setIsListView(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Grid view"
                  accessibilityState={{ selected: !isListView }}
                >
                  <Ionicons name="grid-outline" size={18} color={!isListView ? "#FFFFFF" : colors.muted} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.viewButton, isListView && { backgroundColor: colors.accent }]}
                  onPress={() => setIsListView(true)}
                  accessibilityRole="button"
                  accessibilityLabel="List view"
                  accessibilityState={{ selected: isListView }}
                >
                  <Ionicons name="list-outline" size={19} color={isListView ? "#FFFFFF" : colors.muted} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {categoriesLoading ? (
            <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>Loading service categories…</Text>
            </View>
          ) : categoriesError ? (
            <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Could not load categories</Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{categoriesError}</Text>
            </View>
          ) : sortedServices.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={30} color={colors.muted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching services</Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>Try a different service or provider name.</Text>
            </View>
          ) : isListView ? (
            <View style={styles.list}>
              {sortedServices.map((service, index) => (
                <AnimatedServiceCard key={service.id} delay={index * 55} style={{ width: "100%" }}>
                <TouchableOpacity
                  key={service.id}
                  style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => openService(service)}
                  activeOpacity={0.78}
                >
                  <Image source={service.image} style={styles.listImage} />
                  <View style={styles.listCopy}>
                    <Text style={[styles.listTitle, { color: colors.text }]}>{service.provider}</Text>
                    <Text style={[styles.listServiceName, { color: colors.muted }]}>{service.title} · {service.distance}</Text>
                    <Text style={[styles.listDescription, { color: colors.muted }]} numberOfLines={2}>{service.description}</Text>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={13} color="#F5A623" />
                      <Text style={[styles.rating, { color: colors.text }]}>{service.rating}</Text>
                      <Text style={[styles.ratingCaption, { color: colors.muted }]}> · Recommended provider</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </TouchableOpacity>
                </AnimatedServiceCard>
              ))}
            </View>
          ) : (
            <View style={styles.grid}>
              {sortedServices.map((service, index) => (
                <AnimatedServiceCard key={service.id} delay={index * 55} style={{ width: GRID_CARD_WIDTH }}>
                <TouchableOpacity
                  key={service.id}
                  style={[styles.gridCard, { width: GRID_CARD_WIDTH, backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => openService(service)}
                  activeOpacity={0.78}
                >
                  <Image source={service.image} style={styles.gridImage} />
                  <Text style={[styles.gridTitle, { color: colors.text }]}>{service.title}</Text>
                  <Text style={[styles.gridSubtitle, { color: colors.muted }]} numberOfLines={2}>{service.description}</Text>
                  <View style={styles.gridFooter}>
                    <Ionicons name="star" size={12} color="#F5A623" />
                    <Text style={[styles.gridRating, { color: colors.text }]}>{service.rating}</Text>
                    <Text style={[styles.gridDistance, { color: colors.muted }]}>{service.distance}</Text>
                  </View>
                </TouchableOpacity>
                </AnimatedServiceCard>
              ))}
            </View>
          )}
          <View style={{ height: 112 }} />
        </ScrollView>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#13131B" },
  page: { flex: 1, paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0 },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 20 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 22 },
  backButton: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  headerCopy: { flex: 1, marginHorizontal: 12 },
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { marginTop: 3, fontSize: 12, fontWeight: "600" },
  modeToggle: { minWidth: 76, height: 40, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 10 },
  toggleTrack: { width: 26, height: 15, borderRadius: 8, justifyContent: "center", paddingHorizontal: 2 },
  toggleThumb: { width: 11, height: 11, borderRadius: 6, backgroundColor: "#FFFFFF" },
  searchBox: { height: 50, borderRadius: 16, borderWidth: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, marginBottom: 24 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, paddingVertical: 0 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14, zIndex: 10, elevation: 10 },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  resultCount: { marginTop: 3, fontSize: 12, fontWeight: "500" },
  sectionActions: { flexDirection: "row", alignItems: "center", gap: 7, zIndex: 5 },
  sortControlWrap: { position: "relative", zIndex: 10 },
  sortButton: { height: 40, minWidth: 92, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 9 },
  sortButtonText: { fontSize: 11, fontWeight: "700" },
  sortMenu: { position: "absolute", top: 47, right: 0, width: 218, borderWidth: 1, borderRadius: 16, padding: 7, zIndex: 20, elevation: 20, shadowColor: "#111326", shadowOpacity: 0.24, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  sortMenuTitle: { paddingHorizontal: 10, paddingTop: 7, paddingBottom: 6, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  sortOption: { minHeight: 42, borderRadius: 11, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 9 },
  sortOptionText: { flex: 1, fontSize: 12, fontWeight: "700" },
  viewSwitch: { flexDirection: "row", padding: 4, borderWidth: 1, borderRadius: 13, gap: 3 },
  viewButton: { width: 34, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  gridCard: { minHeight: 174, borderRadius: 18, borderWidth: 1, padding: 10, alignItems: "flex-start", elevation: 3, shadowColor: "#111326", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  gridImage: { width: "100%", height: 82, borderRadius: 12, marginBottom: 9 },
  gridIcon: { width: 54, height: 54, borderRadius: 17, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  gridTitle: { fontSize: 15, fontWeight: "800" },
  gridSubtitle: { fontSize: 11, lineHeight: 15, marginTop: 4, minHeight: 30 },
  gridFooter: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  gridRating: { fontSize: 11, fontWeight: "700", marginLeft: 4 },
  gridDistance: { fontSize: 10, marginLeft: "auto" },
  list: { gap: 12 },
  listCard: { minHeight: 112, borderRadius: 17, borderWidth: 1, padding: 14, flexDirection: "row", alignItems: "center", elevation: 2, shadowColor: "#111326", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  listIcon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", marginRight: 12 },
  listImage: { width: 58, height: 58, borderRadius: 14, marginRight: 12 },
  listCopy: { flex: 1, paddingRight: 8 },
  listTitle: { fontSize: 14, fontWeight: "800" },
  listServiceName: { marginTop: 2, fontSize: 11, fontWeight: "700" },
  listDescription: { marginTop: 4, fontSize: 11, lineHeight: 15 },
  ratingRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  rating: { marginLeft: 4, fontSize: 11, fontWeight: "700" },
  ratingCaption: { fontSize: 10 },
  emptyState: { minHeight: 190, borderWidth: 1, borderRadius: 18, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyTitle: { marginTop: 10, fontSize: 15, fontWeight: "800" },
  emptySubtitle: { marginTop: 5, fontSize: 12, textAlign: "center" },
  bottomNavWrap: { position: "absolute", left: 16, right: 16, bottom: 18 },
  bottomNav: { height: 72, borderRadius: 24, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, shadowColor: "#111326", shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  navItem: { width: 60, alignItems: "center", justifyContent: "center" },
  navLabel: { marginTop: 3, fontSize: 11, fontWeight: "600" },
  centerWheelWrap: { width: 76, height: 76, marginTop: -24, borderRadius: 38, alignItems: "center", justifyContent: "center", borderWidth: 3 },
  centerWheel: { width: 85, height: 85 },
});
