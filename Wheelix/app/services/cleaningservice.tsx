import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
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

type CleaningShop = {
  id: string;
  name: string;
  address: string;
  rating: string;
  distance: string;
  detail: string;
  image: number;
};

type SortOption = "default" | "ratingDesc" | "ratingAsc";

const CLEANING_SHOPS: CleaningShop[] = [
  { id: "shine", name: "Shine Auto Care", address: "Nasr City, Cairo", rating: "4.9", distance: "0.8 km", detail: "Interior and exterior cleaning for all car makes", image: require("../../assets/home/1.jpg") },
  { id: "city-shine", name: "City Shine Center", address: "Maadi, Cairo", rating: "4.7", distance: "1.4 km", detail: "Professional car washing and detailing", image: require("../../assets/home/2.jpg") },
  { id: "pro-shine", name: "Pro Shine Garage", address: "Heliopolis, Cairo", rating: "4.8", distance: "1.9 km", detail: "Full interior care and paint-safe exterior wash", image: require("../../assets/home/3.jpg") },
  { id: "wheelix-shine", name: "Wheelix Shine Hub", address: "Dokki, Giza", rating: "4.6", distance: "2.4 km", detail: "Quick cleaning packages and detailing", image: require("../../assets/home/4.jpg") },
];

const { width } = Dimensions.get("window");
const GRID_CARD_WIDTH = (width - 52) / 2;

function AnimatedCleaningCard({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: object }) {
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

export default function CleaningServicePage() {
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isListView, setIsListView] = useState(false);
  const [search, setSearch] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("default");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pageVersion, setPageVersion] = useState(0);

  const colors = isDarkMode
    ? { background: ["#13131B", "#191923", "#25252D"] as [string, string, string], surface: "#20202B", border: "#393944", text: "#F7F8FC", muted: "#AAAAB4", accent: "#A33622" }
    : { background: ["#FFFFFF", "#FAF6F3", "#F3F4F8"] as [string, string, string], surface: "#FFFFFF", border: "#F0E8E3", text: "#13131B", muted: "#786A63", accent: "#A33622" };

  const filteredShops = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return CLEANING_SHOPS;
    return CLEANING_SHOPS.filter((shop) =>
      `${shop.name} ${shop.address} ${shop.detail}`.toLowerCase().includes(query)
    );
  }, [search]);

  const sortedShops = useMemo(() => {
    if (sortOption === "default") return filteredShops;
    return [...filteredShops].sort((left, right) => {
      const difference = Number(left.rating) - Number(right.rating);
      return sortOption === "ratingDesc" ? -difference : difference;
    });
  }, [filteredShops, sortOption]);

  const sortLabel = sortOption === "ratingDesc" ? "Rating ↓" : sortOption === "ratingAsc" ? "Rating ↑" : "Sort";

  const refreshPage = () => {
    setRefreshing(true);
    setSearch("");
    setSortOption("default");
    setIsListView(false);
    setShowSortMenu(false);
    setTimeout(() => {
      setPageVersion((version) => version + 1);
      setRefreshing(false);
    }, 650);
  };

  const openShop = () => router.push("/view");

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background[0] }]}>
      <LinearGradient colors={colors.background} style={StyleSheet.absoluteFill} />
      <StatusBar style={isDarkMode ? "light" : "dark"} />

      <View key={pageVersion} style={styles.page}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { flexGrow: 1 }]}
          alwaysBounceVertical
          bounces
          overScrollMode="always"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refreshPage}
              tintColor="#A33622"
              colors={["#A33622"]}
              progressBackgroundColor={colors.surface}
              size="large"
              progressViewOffset={Platform.OS === "android" ? 18 : 0}
            />
          }
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={21} color={colors.text} />
            </TouchableOpacity>

            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: colors.text }]}>Cleaning</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>Find car cleaning and detailing shops</Text>
            </View>

            <TouchableOpacity
              style={[styles.modeToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}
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
              placeholder="Search cleaning shops"
              placeholderTextColor={colors.muted}
              style={[styles.searchInput, { color: colors.text }]}
              returnKeyType="search"
              accessibilityLabel="Search cleaning shops"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            )}
          </View>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Cleaning shops</Text>
              <Text style={[styles.resultCount, { color: colors.muted }]}>{sortedShops.length} shops available</Text>
            </View>
            <View style={styles.sectionActions}>
              <View style={styles.sortControlWrap}>
                <TouchableOpacity
                  style={[styles.sortButton, {
                    backgroundColor: sortOption === "default" ? colors.surface : colors.accent,
                    borderColor: sortOption === "default" ? colors.border : colors.accent,
                  }]}
                  onPress={() => setShowSortMenu((visible) => !visible)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose cleaning shop sort order"
                  accessibilityState={{ expanded: showSortMenu }}
                >
                  <Ionicons name="swap-vertical" size={16} color={sortOption === "default" ? colors.accent : "#FFFFFF"} />
                  <Text style={[styles.sortButtonText, { color: sortOption === "default" ? colors.text : "#FFFFFF" }]}>{sortLabel}</Text>
                  <Ionicons name={showSortMenu ? "chevron-up" : "chevron-down"} size={13} color={sortOption === "default" ? colors.muted : "#FFFFFF"} />
                </TouchableOpacity>
                {showSortMenu && (
                  <View style={[styles.sortMenu, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.sortMenuTitle, { color: colors.muted }]}>SORT SHOPS BY</Text>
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
                        <Text style={[styles.sortOptionText, { color: sortOption === option ? colors.accent : colors.text }]}>{label}</Text>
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

          {sortedShops.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={30} color={colors.muted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No cleaning shops found</Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>Try a different shop or location.</Text>
            </View>
          ) : isListView ? (
            <View style={styles.list}>
              {sortedShops.map((shop, index) => (
                <AnimatedCleaningCard key={shop.id} delay={index * 55} style={{ width: "100%" }}>
                  <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Image source={shop.image} style={styles.listImage} />
                    <View style={styles.listCopy}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={1}>{shop.name}</Text>
                        <View style={styles.ratingRow}>
                          <Ionicons name="star" size={13} color="#F5A623" />
                          <Text style={[styles.rating, { color: colors.text }]}>{shop.rating}</Text>
                        </View>
                      </View>
                      <Text style={[styles.listAddress, { color: colors.muted }]} numberOfLines={1}>{shop.address} · {shop.distance}</Text>
                      <Text style={[styles.listDescription, { color: colors.muted }]} numberOfLines={2}>{shop.detail}</Text>
                      <TouchableOpacity style={[styles.viewShopButton, { backgroundColor: colors.accent }]} onPress={openShop} accessibilityRole="button" accessibilityLabel={`View ${shop.name}`}>
                        <Text style={styles.viewShopButtonText}>View</Text>
                        <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </AnimatedCleaningCard>
              ))}
            </View>
          ) : (
            <View style={styles.grid}>
              {sortedShops.map((shop, index) => (
                <AnimatedCleaningCard key={shop.id} delay={index * 55} style={{ width: GRID_CARD_WIDTH }}>
                  <View style={[styles.gridCard, { width: GRID_CARD_WIDTH, backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Image source={shop.image} style={styles.gridImage} />
                    <View style={styles.gridCopy}>
                      <Text style={[styles.gridTitle, { color: colors.text }]} numberOfLines={1}>{shop.name}</Text>
                      <Text style={[styles.gridSubtitle, { color: colors.muted }]} numberOfLines={1}>{shop.address} · {shop.distance}</Text>
                      <Text style={[styles.gridDescription, { color: colors.muted }]} numberOfLines={2}>{shop.detail}</Text>
                      <View style={styles.gridFooter}>
                        <View style={styles.ratingRow}>
                          <Ionicons name="star" size={13} color="#F5A623" />
                          <Text style={[styles.gridRating, { color: colors.text }]}>{shop.rating}</Text>
                        </View>
                      </View>
                      <TouchableOpacity style={[styles.viewShopButton, { backgroundColor: colors.accent }]} onPress={openShop} accessibilityRole="button" accessibilityLabel={`View ${shop.name}`}>
                        <Text style={styles.viewShopButtonText}>View</Text>
                        <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </AnimatedCleaningCard>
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
  sectionActions: { flexDirection: "row", alignItems: "center", gap: 7, zIndex: 10 },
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
  gridCard: { minHeight: 240, borderRadius: 18, borderWidth: 1, padding: 10, alignItems: "stretch", elevation: 3, shadowColor: "#111326", shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  gridImage: { width: "100%", height: 88, borderRadius: 12, marginBottom: 9 },
  gridCopy: { flex: 1, alignItems: "stretch" },
  gridTitle: { fontSize: 13, fontWeight: "800" },
  gridSubtitle: { fontSize: 10, marginTop: 4 },
  gridDescription: { fontSize: 10, lineHeight: 14, marginTop: 5, minHeight: 28 },
  gridFooter: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  gridRating: { fontSize: 11, fontWeight: "700", marginLeft: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  viewShopButton: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 11, marginTop: 9 },
  viewShopButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  list: { gap: 12 },
  listCard: { minHeight: 144, borderRadius: 18, borderWidth: 1, padding: 11, flexDirection: "row", alignItems: "center", elevation: 3, shadowColor: "#111326", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  listImage: { width: 78, height: 118, borderRadius: 13, marginRight: 11 },
  listCopy: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 5 },
  listTitle: { flex: 1, fontSize: 14, fontWeight: "800" },
  rating: { fontSize: 11, fontWeight: "700" },
  listAddress: { marginTop: 4, fontSize: 11 },
  listDescription: { marginTop: 5, fontSize: 11, lineHeight: 15 },
  emptyState: { minHeight: 190, borderWidth: 1, borderRadius: 18, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyTitle: { marginTop: 10, fontSize: 15, fontWeight: "800" },
  emptySubtitle: { marginTop: 5, fontSize: 12, textAlign: "center" },
});
