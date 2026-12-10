import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Dimensions, Image, Linking, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "@/lib/supabase";

export type DirectoryShop = {
  id: string;
  branchId: string;
  serviceId: string;
  name: string;
  address: string;
  rating: string;
  detail: string;
  image: number;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
};
type SortOption = "default" | "ratingDesc" | "ratingAsc";

const PHOTOS = [require("../../assets/home/1.jpg"), require("../../assets/home/2.jpg"), require("../../assets/home/3.jpg"), require("../../assets/home/4.jpg")];
const { width } = Dimensions.get("window");
const GRID_CARD_WIDTH = (width - 48) / 2;

function categorySlug(title: string): string {
  if (title.toLowerCase().includes("electrical")) return "electrical";
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function ServiceDirectory({ title: requestedTitle, subtitle: requestedSubtitle, openMaps = false, sortByRating = false }: { title?: string; subtitle?: string; openMaps?: boolean; sortByRating?: boolean }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ title?: string; subtitle?: string }>();
  const title = requestedTitle ?? (typeof params.title === "string" ? params.title : "Services");
  const subtitle = requestedSubtitle ?? (typeof params.subtitle === "string" ? params.subtitle : "Browse approved services near you.");
  const [shops, setShops] = useState<DirectoryShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("default");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [isListView, setIsListView] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const { data: category, error: categoryError } = await supabase
          .from("service_categories")
          .select("id")
          .eq("slug", categorySlug(title))
          .eq("is_visible", true)
          .maybeSingle();
        if (categoryError) throw categoryError;
        if (!category) {
          if (active) setShops([]);
          return;
        }

        const { data: serviceRows, error: servicesError } = await supabase
          .from("services")
          .select("id,shop_id,branch_id,name,description,price,image_url")
          .eq("category_id", category.id)
          .eq("is_active", true);
        if (servicesError) throw servicesError;
        const serviceList = serviceRows ?? [];
        const shopIds = [...new Set(serviceList.map((service) => service.shop_id))];
        if (shopIds.length === 0) {
          if (active) setShops([]);
          return;
        }

        const [shopResult, branchResult] = await Promise.all([
          supabase
            .from("shops")
            .select("id,business_name,description")
            .in("id", shopIds)
            .eq("status", "approved"),
          supabase
            .from("shop_branches")
            .select("id,shop_id,name,address,latitude,longitude")
            .in("shop_id", shopIds)
            .eq("is_active", true),
        ]);
        if (shopResult.error) throw shopResult.error;
        if (branchResult.error) throw branchResult.error;

        const shopsById = new Map((shopResult.data ?? []).map((shop) => [shop.id, shop]));
        const branchesByShop = new Map<string, NonNullable<typeof branchResult.data>>();
        for (const branch of branchResult.data ?? []) {
          const branches = branchesByShop.get(branch.shop_id) ?? [];
          branches.push(branch);
          branchesByShop.set(branch.shop_id, branches);
        }

        const results = serviceList.flatMap((service, index) => {
          const shop = shopsById.get(service.shop_id);
          if (!shop) return [];
          const branches = (branchesByShop.get(service.shop_id) ?? []).filter(
            (branch) => !service.branch_id || branch.id === service.branch_id,
          );
          return branches.map((branch) => ({
            id: shop.id,
            branchId: branch.id,
            serviceId: service.id,
            name: shop.business_name,
            address: branch.address,
            rating: "New",
            detail: `${service.name} · ${Number(service.price).toFixed(2)} EGP${service.description ? ` · ${service.description}` : ""}`,
            image: PHOTOS[index % PHOTOS.length],
            imageUrl: service.image_url,
            latitude: branch.latitude === null ? null : Number(branch.latitude),
            longitude: branch.longitude === null ? null : Number(branch.longitude),
          }));
        });
        if (active) setShops(results);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load services.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [title]);

  const results = useMemo(() => {
    const matchingShops = shops.filter((shop) => `${shop.name} ${shop.address} ${shop.detail}`.toLowerCase().includes(search.trim().toLowerCase()));
    if (!sortByRating || sortOption === "default") return matchingShops;
    return [...matchingShops].sort((left, right) => {
      const difference = Number(left.rating) - Number(right.rating);
      return sortOption === "ratingDesc" ? -difference : difference;
    });
  }, [shops, search, sortByRating, sortOption]);
  const sortLabel = sortOption === "ratingDesc" ? "Rating ↓" : sortOption === "ratingAsc" ? "Rating ↑" : "Sort";

  const openShop = (shop: DirectoryShop) => {
    if (!openMaps) return;
    const query = shop.latitude !== null && shop.longitude !== null
      ? `${shop.latitude},${shop.longitude}`
      : `${shop.name}, ${shop.address}`;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  const openShopDetails = (shop: DirectoryShop) =>
    router.push({
      pathname: "/view",
      params: {
        shopId: shop.id,
        branchId: shop.branchId,
        serviceId: shop.serviceId,
      },
    });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={["#13131B", "#191923", "#25252D"]} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Go back"><Ionicons name="arrow-back" size={21} color="#F7F8FC" /></Pressable>
          <View style={{ flex: 1 }}><Text style={styles.title}>{title}</Text><Text style={styles.subtitle}>{subtitle}</Text></View>
        </View>
        <View style={styles.search}>
          <Ionicons name="search-outline" size={19} color="#AAAAB4" />
          <TextInput value={search} onChangeText={setSearch} placeholder={`Search ${title.toLowerCase()} shops`} placeholderTextColor="#AAAAB4" style={styles.input} />
          {search ? <Pressable onPress={() => setSearch("")}><Ionicons name="close-circle" size={18} color="#AAAAB4" /></Pressable> : null}
        </View>
        <View style={styles.resultsHeader}>
          <Text style={styles.sectionTitle}>Nearby shops</Text>
          <View style={styles.resultsActions}>
            {sortByRating && (
              <View style={styles.sortControlWrap}>
              <TouchableOpacity
                style={[styles.sortButton, sortOption !== "default" && styles.sortButtonActive]}
                onPress={() => setShowSortMenu((visible) => !visible)}
                accessibilityRole="button"
                accessibilityLabel="Choose shop sort order"
                accessibilityState={{ expanded: showSortMenu }}
              >
                <Ionicons name="swap-vertical" size={16} color={sortOption === "default" ? "#A33622" : "#FFFFFF"} />
                <Text style={[styles.sortButtonText, sortOption !== "default" && styles.sortButtonTextActive]}>{sortLabel}</Text>
                <Ionicons name={showSortMenu ? "chevron-up" : "chevron-down"} size={13} color={sortOption === "default" ? "#AAAAB4" : "#FFFFFF"} />
              </TouchableOpacity>
              {showSortMenu && (
                <View style={styles.sortMenu}>
                  <Text style={styles.sortMenuTitle}>SORT SHOPS BY</Text>
                  {([
                    ["default", "Default order", "list-outline"],
                    ["ratingDesc", "Rating: high to low", "arrow-down"],
                    ["ratingAsc", "Rating: low to high", "arrow-up"],
                  ] as [SortOption, string, keyof typeof Ionicons.glyphMap][]).map(([option, label, icon]) => (
                    <TouchableOpacity
                      key={option}
                      style={[styles.sortOption, sortOption === option && styles.sortOptionActive]}
                      onPress={() => {
                        setSortOption(option);
                        setShowSortMenu(false);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: sortOption === option }}
                    >
                      <Ionicons name={icon} size={16} color={sortOption === option ? "#A33622" : "#AAAAB4"} />
                      <Text style={[styles.sortOptionText, sortOption === option && styles.sortOptionTextActive]}>{label}</Text>
                      {sortOption === option && <Ionicons name="checkmark-circle" size={17} color="#A33622" />}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              </View>
            )}
            <View style={styles.viewSwitch}>
              <TouchableOpacity
                style={[styles.viewButton, !isListView && styles.viewButtonActive]}
                onPress={() => setIsListView(false)}
                accessibilityRole="button"
                accessibilityLabel="Grid view"
                accessibilityState={{ selected: !isListView }}
              >
                <Ionicons name="grid-outline" size={17} color={!isListView ? "#FFFFFF" : "#AAAAB4"} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewButton, isListView && styles.viewButtonActive]}
                onPress={() => setIsListView(true)}
                accessibilityRole="button"
                accessibilityLabel="List view"
                accessibilityState={{ selected: isListView }}
              >
                <Ionicons name="list-outline" size={18} color={isListView ? "#FFFFFF" : "#AAAAB4"} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <Text style={styles.count}>{loading ? "Loading services…" : `${results.length} places`}</Text>
        {loading ? (
          <View style={styles.empty}><ActivityIndicator color="#A33622" /></View>
        ) : error ? (
          <View style={styles.empty}><Text style={styles.emptyTitle}>Could not load services</Text><Text style={styles.emptyText}>{error}</Text></View>
        ) : results.length ? (
          isListView ? (
            <View style={styles.list}>
              {results.map((shop) => (
                <View key={`${shop.serviceId}:${shop.branchId}`} style={styles.listCard}>
                  <Image source={shop.imageUrl ? { uri: shop.imageUrl } : shop.image} style={styles.listPhoto} />
                  <View style={styles.listContent}>
                    <View style={styles.nameRow}>
                      <Text style={styles.shopName} numberOfLines={1}>{shop.name}</Text>
                      <View style={styles.rating}><Ionicons name="star" size={13} color="#F5A623" /><Text style={styles.ratingText}>{shop.rating}</Text></View>
                    </View>
                    <View style={styles.addressRow}><Ionicons name="location-outline" size={14} color="#AAAAB4" /><Text style={styles.address} numberOfLines={1}>{shop.address}</Text></View>
                    <Text style={styles.detail} numberOfLines={2}>{shop.detail}</Text>
                    <View style={styles.cardActions}>
                      {openMaps && <TouchableOpacity style={styles.mapButton} onPress={() => openShop(shop)}><Text style={styles.mapText}>Maps</Text></TouchableOpacity>}
                      <TouchableOpacity style={styles.viewButtonAction} onPress={() => openShopDetails(shop)} accessibilityRole="button" accessibilityLabel={`View ${shop.name}`}>
                        <Text style={styles.viewButtonText}>View</Text><Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.grid}>
              {results.map((shop) => (
                <View key={`${shop.serviceId}:${shop.branchId}`} style={styles.gridCard}>
                  <Image source={shop.imageUrl ? { uri: shop.imageUrl } : shop.image} style={styles.photo} />
                  <View style={styles.shopContent}>
                    <View style={styles.nameRow}>
                      <Text style={styles.shopName} numberOfLines={1}>{shop.name}</Text>
                      <View style={styles.rating}><Ionicons name="star" size={12} color="#F5A623" /><Text style={styles.ratingText}>{shop.rating}</Text></View>
                    </View>
                    <View style={styles.addressRow}><Ionicons name="location-outline" size={13} color="#AAAAB4" /><Text style={styles.address} numberOfLines={1}>{shop.address}</Text></View>
                    <Text style={styles.detail} numberOfLines={2}>{shop.detail}</Text>
                    <TouchableOpacity style={styles.viewButtonAction} onPress={() => openShopDetails(shop)} accessibilityRole="button" accessibilityLabel={`View ${shop.name}`}>
                      <Text style={styles.viewButtonText}>View</Text><Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                    {openMaps && <TouchableOpacity style={styles.mapButton} onPress={() => openShop(shop)}><Text style={styles.mapText}>Open in Google Maps</Text><Ionicons name="open-outline" size={14} color="#E6A28E" /></TouchableOpacity>}
                  </View>
                </View>
              ))}
            </View>
          )
        ) : <View style={styles.empty}><Ionicons name="search-outline" size={28} color="#AAAAB4" /><Text style={styles.emptyTitle}>No shops found</Text><Text style={styles.emptyText}>Try a different search.</Text></View>}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#13131B" }, content: { paddingHorizontal: 18, paddingTop: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 22 }, back: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: "#393944", backgroundColor: "#20202B", alignItems: "center", justifyContent: "center" },
  title: { color: "#F7F8FC", fontSize: 22, fontWeight: "800" }, subtitle: { color: "#AAAAB4", fontSize: 12, marginTop: 3 },
  search: { height: 50, borderRadius: 16, borderWidth: 1, borderColor: "#393944", backgroundColor: "#20202B", flexDirection: "row", alignItems: "center", paddingHorizontal: 14, marginBottom: 23 }, input: { flex: 1, color: "#F7F8FC", marginLeft: 10, fontSize: 14 },
  resultsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 10, elevation: 10 },
  resultsActions: { flexDirection: "row", alignItems: "center", gap: 7 },
  sectionTitle: { color: "#F7F8FC", fontSize: 18, fontWeight: "800" }, count: { color: "#AAAAB4", fontSize: 12, marginTop: 4, marginBottom: 14 },
  viewSwitch: { flexDirection: "row", padding: 4, gap: 3, borderWidth: 1, borderRadius: 13, borderColor: "#393944", backgroundColor: "#20202B" },
  viewButton: { width: 31, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  viewButtonActive: { backgroundColor: "#A33622" },
  sortControlWrap: { position: "relative", zIndex: 10 },
  sortButton: { height: 40, minWidth: 92, borderRadius: 14, borderWidth: 1, borderColor: "#393944", backgroundColor: "#20202B", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 9 },
  sortButtonActive: { backgroundColor: "#A33622", borderColor: "#A33622" },
  sortButtonText: { color: "#F7F8FC", fontSize: 11, fontWeight: "700" },
  sortButtonTextActive: { color: "#FFFFFF" },
  sortMenu: { position: "absolute", top: 47, right: 0, width: 218, borderWidth: 1, borderColor: "#393944", borderRadius: 16, backgroundColor: "#20202B", padding: 7, zIndex: 20, elevation: 20, shadowColor: "#111326", shadowOpacity: 0.24, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  sortMenuTitle: { color: "#AAAAB4", paddingHorizontal: 10, paddingTop: 7, paddingBottom: 6, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  sortOption: { minHeight: 42, borderRadius: 11, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 9 },
  sortOptionActive: { backgroundColor: "#302124" },
  sortOptionText: { flex: 1, color: "#F7F8FC", fontSize: 12, fontWeight: "700" },
  sortOptionTextActive: { color: "#A33622" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  gridCard: { width: GRID_CARD_WIDTH, minHeight: 230, borderWidth: 1, borderColor: "#393944", backgroundColor: "#20202B", borderRadius: 18, overflow: "hidden", elevation: 3, shadowColor: "#111326", shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  photo: { width: "100%", height: 102 }, shopContent: { flex: 1, padding: 10 }, nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 }, shopName: { color: "#F7F8FC", fontSize: 13, fontWeight: "800", flex: 1 }, rating: { flexDirection: "row", alignItems: "center", gap: 3 }, ratingText: { color: "#F7F8FC", fontSize: 11, fontWeight: "700" },
  addressRow: { flexDirection: "row", alignItems: "center", marginTop: 7, gap: 4 }, address: { color: "#AAAAB4", fontSize: 11, flex: 1 }, detail: { color: "#AAAAB4", fontSize: 11, lineHeight: 15, marginTop: 6, minHeight: 30 },
  list: { gap: 11 }, listCard: { minHeight: 132, borderWidth: 1, borderColor: "#393944", backgroundColor: "#20202B", borderRadius: 18, overflow: "hidden", padding: 11, flexDirection: "row", alignItems: "center", elevation: 3, shadowColor: "#111326", shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }, listPhoto: { width: 78, height: 94, borderRadius: 13, marginRight: 11 }, listContent: { flex: 1 },
  cardActions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, marginTop: 8 },
  viewButtonAction: { minHeight: 34, borderRadius: 10, backgroundColor: "#A33622", paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 9 },
  viewButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  mapButton: { minHeight: 32, borderRadius: 10, borderWidth: 1, borderColor: "#49302F", backgroundColor: "#302124", paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, marginTop: 8 },
  mapText: { color: "#E6A28E", fontSize: 11, fontWeight: "700" },
  empty: { minHeight: 190, alignItems: "center", justifyContent: "center", borderRadius: 18, borderWidth: 1, borderColor: "#393944", backgroundColor: "#20202B" }, emptyTitle: { color: "#F7F8FC", fontSize: 15, fontWeight: "800", marginTop: 10 }, emptyText: { color: "#AAAAB4", fontSize: 12, marginTop: 5 }, note: { color: "#777783", fontSize: 11, lineHeight: 16, textAlign: "center", marginTop: 5 },
});
