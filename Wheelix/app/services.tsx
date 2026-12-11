import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StatusBar as NativeStatusBar,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ApprovedShop,
  CategoryRecord,
  fetchActiveCategories,
  fetchApprovedShops,
  getShopImageSource,
} from "../lib/marketplace";

type SortOption = "default" | "ratingDesc" | "ratingAsc";

const CITY_FILTERS = ["All", "Cairo", "Giza", "Alexandria"];

export default function ServicesPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ categoryId?: string; categoryName?: string }>();

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [shops, setShops] = useState<ApprovedShop[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(params.categoryId ?? "ALL");
  const [cityFilter, setCityFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const colors = isDarkMode
    ? {
        background: ["#13131B", "#191923", "#25252D"] as [string, string, string],
        surface: "#20202B",
        border: "#393944",
        text: "#F7F8FC",
        muted: "#AAAAB4",
        accent: "#A33622",
      }
    : {
        background: ["#FFFFFF", "#FAF6F3", "#F3F4F8"] as [string, string, string],
        surface: "#FFFFFF",
        border: "#F0E8E3",
        text: "#13131B",
        muted: "#786A63",
        accent: "#A33622",
      };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, approved] = await Promise.all([
        fetchActiveCategories(),
        fetchApprovedShops(),
      ]);
      setCategories(cats);
      setShops(approved);
      if (params.categoryId && cats.some((c) => c.id === params.categoryId)) {
        setSelectedCategoryId(params.categoryId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load services.");
    } finally {
      setLoading(false);
    }
  }, [params.categoryId]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = shops.filter((shop) => {
      const matchesCat =
        selectedCategoryId === "ALL" ||
        shop.services.some((sv) => sv.category_id === selectedCategoryId);
      if (!matchesCat) return false;

      if (cityFilter !== "All") {
        const cityNeedle = cityFilter.toLowerCase();
        const inCity = shop.branches.some((b) =>
          `${b.name} ${b.address}`.toLowerCase().includes(cityNeedle)
        );
        if (!inCity) return false;
      }

      if (!q) return true;
      return (
        shop.name.toLowerCase().includes(q) ||
        shop.branches.some((b) => `${b.name} ${b.address}`.toLowerCase().includes(q)) ||
        shop.services.some((sv) => sv.title.toLowerCase().includes(q))
      );
    });

    if (sortBy === "ratingDesc") return [...list].sort((a, b) => b.rating_avg - a.rating_avg);
    if (sortBy === "ratingAsc") return [...list].sort((a, b) => a.rating_avg - b.rating_avg);
    return list;
  }, [shops, selectedCategoryId, cityFilter, searchQuery, sortBy]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background[0] }}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <LinearGradient colors={colors.background} style={StyleSheet.absoluteFill} />

      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
        }}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <Pressable
              style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={[styles.title, { color: colors.text }]}>
                {params.categoryName ? params.categoryName : "Services"}
              </Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>
                Browse visible car-care categories & approved shops
              </Text>
            </View>
            <Pressable
              style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => setIsDarkMode((v) => !v)}
            >
              <Ionicons
                name={isDarkMode ? "moon" : "sunny-outline"}
                size={18}
                color={colors.accent}
              />
            </Pressable>
          </View>

          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.muted} />
            <TextInput
              placeholder="Search shop, service item, or area..."
              placeholderTextColor={colors.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <TouchableOpacity
              style={[
                styles.chip,
                {
                  backgroundColor: selectedCategoryId === "ALL" ? colors.accent : colors.surface,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setSelectedCategoryId("ALL")}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: selectedCategoryId === "ALL" ? "#fff" : colors.text },
                ]}
              >
                All Services
              </Text>
            </TouchableOpacity>
            {categories.map((c) => {
              const active = selectedCategoryId === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setSelectedCategoryId(c.id)}
                >
                  <Text style={[styles.chipText, { color: active ? "#fff" : colors.text }]}>
                    {c.icon} {c.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {CITY_FILTERS.map((city) => {
              const active = cityFilter === city;
              return (
                <TouchableOpacity
                  key={city}
                  style={[
                    styles.chipSmall,
                    {
                      backgroundColor: active ? "#302124" : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                  onPress={() => setCityFilter(city)}
                >
                  <Text
                    style={{
                      color: active ? "#fff" : colors.muted,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    {city}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[
                styles.chipSmall,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() =>
                setSortBy((prev) =>
                  prev === "default" ? "ratingDesc" : prev === "ratingDesc" ? "ratingAsc" : "default"
                )
              }
            >
              <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "700" }}>
                Sort:{" "}
                {sortBy === "default"
                  ? "Default"
                  : sortBy === "ratingDesc"
                    ? "Rating ↓"
                    : "Rating ↑"}
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {loading ? (
            <View style={{ paddingVertical: 40, alignItems: "center" }}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : error ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Failed to load services
              </Text>
              <Text style={{ color: colors.muted, textAlign: "center" }}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => void loadData()}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : filteredShops.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="car-outline" size={34} color={colors.accent} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No matching approved shops
              </Text>
              <Text style={{ color: colors.muted, textAlign: "center" }}>
                Try clearing your filters or selecting another service category.
              </Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => {
                  setSelectedCategoryId("ALL");
                  setCityFilter("All");
                  setSearchQuery("");
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>Clear filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredShops.map((shop, idx) => {
              const matchingServices =
                selectedCategoryId === "ALL"
                  ? shop.services
                  : shop.services.filter((sv) => sv.category_id === selectedCategoryId);
              const branch = shop.branches[0];
              return (
                <TouchableOpacity
                  key={shop.id}
                  style={[
                    styles.shopCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: "/view",
                      params: {
                        shopId: shop.id,
                        branchId: branch?.id,
                        categoryId: selectedCategoryId !== "ALL" ? selectedCategoryId : undefined,
                      },
                    })
                  }
                >
                  <Image
                    source={getShopImageSource(shop.photos[0]?.url ?? shop.logo_url, idx)}
                    style={styles.shopImage}
                  />
                  <View style={styles.shopBody}>
                    <View style={styles.shopTop}>
                      <Text style={[styles.shopName, { color: colors.text }]} numberOfLines={1}>
                        {shop.name}
                      </Text>
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={12} color="#F5A623" />
                        <Text style={styles.ratingText}>
                          {(shop.rating_avg || 5.0).toFixed(1)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.shopAddress, { color: colors.muted }]} numberOfLines={1}>
                      {branch ? `${branch.name} · ${branch.address}` : "Cairo, Egypt"}
                    </Text>
                    <Text style={[styles.shopItems, { color: colors.accent }]} numberOfLines={1}>
                      {matchingServices.map((s) => `${s.title} (${s.price} EGP)`).join(" · ")}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 10 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipRow: { gap: 8, paddingBottom: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: "700" },
  chipSmall: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  shopCard: {
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
    gap: 12,
  },
  shopImage: { width: 82, height: 82, borderRadius: 12 },
  shopBody: { flex: 1, justifyContent: "space-between" },
  shopTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  shopName: { flex: 1, fontSize: 15, fontWeight: "800" },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#302B20",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
  },
  ratingText: { color: "#F5A623", fontSize: 12, fontWeight: "800" },
  shopAddress: { fontSize: 12, fontWeight: "600" },
  shopItems: { fontSize: 12, fontWeight: "700" },
  emptyBox: {
    marginTop: 20,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800" },
  retryBtn: {
    marginTop: 8,
    backgroundColor: "#A33622",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
});