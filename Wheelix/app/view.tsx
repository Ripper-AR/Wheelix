import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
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
import { useCart } from "../context/CartContext";
import { useFavorites } from "../context/FavoritesContext";
import {
  ApprovedShop,
  CategoryRecord,
  fetchActiveCategories,
  fetchApprovedShopDetails,
  getShopImageSource,
} from "../lib/marketplace";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ViewPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ shopId?: string; branchId?: string; categoryId?: string }>();
  const { setCartSelection } = useCart();
  const { isFavorite, addFavorite, removeFavorite } = useFavorites();

  const [shop, setShop] = useState<ApprovedShop | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(params.branchId ?? null);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShop = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [details, cats] = await Promise.all([
        fetchApprovedShopDetails(params.shopId),
        fetchActiveCategories(),
      ]);
      setShop(details);
      setCategories(cats);
      setSelected({});
      if (details) {
        const defaultBranch =
          details.branches.find((b) => b.id === params.branchId)?.id ??
          details.branches[0]?.id ??
          null;
        setSelectedBranchId(defaultBranch);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load shop details.");
    } finally {
      setLoading(false);
    }
  }, [params.shopId, params.branchId]);

  useFocusEffect(
    useCallback(() => {
      void loadShop();
    }, [loadShop])
  );

  const activeBranch = useMemo(() => {
    if (!shop || shop.branches.length === 0) return null;
    return shop.branches.find((b) => b.id === selectedBranchId) ?? shop.branches[0];
  }, [shop, selectedBranchId]);

  const serviceSections = useMemo(() => {
    if (!shop) return [];
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const grouped = new Map<string, { title: string; items: ApprovedShop["services"] }>();

    for (const sv of shop.services) {
      if (params.categoryId && sv.category_id !== params.categoryId) continue;
      const cat = catMap.get(sv.category_id);
      const key = sv.category_id;
      const title = cat ? `${cat.icon} ${cat.name}` : sv.group_name || "Services";
      const existing = grouped.get(key);
      if (existing) existing.items.push(sv);
      else grouped.set(key, { title, items: [sv] });
    }

    return Array.from(grouped.values());
  }, [shop, categories, params.categoryId]);

  const selectedItems = useMemo(() => {
    if (!shop) return [];
    return shop.services.filter((sv) => selected[sv.id]);
  }, [shop, selected]);

  const chosenCount = selectedItems.length;

  const openShopLocation = () => {
    if (!activeBranch) return;
    const query =
      activeBranch.latitude !== null && activeBranch.longitude !== null
        ? `${activeBranch.latitude},${activeBranch.longitude}`
        : activeBranch.address;
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    void Linking.openURL(mapsUrl);
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleFavorite = () => {
    if (!shop || !activeBranch) return;
    if (isFavorite(activeBranch.id)) {
      void removeFavorite(activeBranch.id);
    } else {
      void addFavorite({
        id: activeBranch.id,
        shopId: shop.id,
        name: shop.name,
        location: activeBranch.address || activeBranch.name,
        rating: shop.rating_avg || 5.0,
        image: getShopImageSource(shop.photos[0]?.url ?? shop.logo_url),
      });
    }
  };

  const handleContinue = () => {
    if (!shop || !activeBranch || selectedItems.length === 0) return;
    setCartSelection({
      shopId: shop.id,
      shopName: shop.name,
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      branchAddress: activeBranch.address,
      items: selectedItems.map((sv) => ({
        id: sv.id,
        title: sv.title,
        description: sv.description ?? "",
        price: sv.price,
        durationMinutes: sv.duration_minutes,
      })),
    });
    router.push("/cart");
  };

  const favActive = activeBranch ? isFavorite(activeBranch.id) : false;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <LinearGradient colors={["#13131B", "#191923", "#25252D"]} style={StyleSheet.absoluteFill} />
      <View style={styles.topGlow} />

      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
        }}
      >
        <RefreshableScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          onRefreshComplete={() => void loadShop()}
        >
          <View style={styles.headerRow}>
            <Pressable style={styles.headerIconBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={20} color="#F7F8FC" />
            </Pressable>

            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>Station Details</Text>
              <Text style={styles.headerSubtitle}>Choose one or more services</Text>
            </View>

            <Pressable style={styles.headerIconBtn} onPress={handleToggleFavorite}>
              <Ionicons
                name={favActive ? "heart" : "heart-outline"}
                size={20}
                color={favActive ? "#E23744" : "#F7F8FC"}
              />
            </Pressable>
          </View>

          {loading ? (
            <View style={{ paddingVertical: 60, alignItems: "center" }}>
              <ActivityIndicator color="#A33622" />
            </View>
          ) : error || !shop ? (
            <View style={styles.emptyCard}>
              <Ionicons name="storefront-outline" size={40} color="#A33622" />
              <Text style={styles.emptyTitle}>
                {error ? "Could not load shop" : "No approved shop found"}
              </Text>
              <Text style={styles.emptySub}>
                {error ?? "Once an admin approves a shop with active items, it will appear here."}
              </Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => void loadShop()}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.heroCard}>
                <Image
                  source={getShopImageSource(shop.photos[0]?.url ?? shop.logo_url)}
                  style={styles.heroImage}
                  resizeMode="cover"
                />

                <View style={styles.heroBody}>
                  <View style={styles.heroTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.shopName}>{shop.name}</Text>
                      <View style={styles.locationRow}>
                        <Ionicons name="location-outline" size={14} color="#8D94A5" />
                        <Text style={styles.shopLocation}>
                          {activeBranch
                            ? `${activeBranch.name} · ${activeBranch.address}`
                            : "Cairo, Egypt"}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.locationButton}
                      onPress={openShopLocation}
                      accessibilityRole="button"
                      accessibilityLabel="Open branch location in Google Maps"
                    >
                      <Ionicons name="navigate-outline" size={19} color="#A33622" />
                    </TouchableOpacity>
                  </View>

                  {!!shop.description && <Text style={styles.shopDesc}>{shop.description}</Text>}

                  {shop.branches.length > 1 && (
                    <View style={styles.branchRow}>
                      {shop.branches.map((b) => {
                        const active = b.id === activeBranch?.id;
                        return (
                          <TouchableOpacity
                            key={b.id}
                            style={[styles.branchChip, active && styles.branchChipActive]}
                            onPress={() => setSelectedBranchId(b.id)}
                          >
                            <Text style={[styles.branchChipText, active && { color: "#fff" }]}>
                              {b.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  <View style={styles.metaRow}>
                    <View style={styles.ratingChip}>
                      <Ionicons name="star" size={13} color="#F5A623" />
                      <Text style={styles.ratingText}>{(shop.rating_avg || 5.0).toFixed(1)}</Text>
                    </View>

                    <View style={styles.selectionChip}>
                      <Text style={styles.selectionText}>{chosenCount} selected</Text>
                    </View>
                  </View>
                </View>
              </View>

              {(shop.hours.length > 0 || shop.breaks.length > 0) && (
                <View style={styles.hoursCard}>
                  <Text style={styles.hoursTitle}>Hours & Breaks</Text>
                  {shop.hours.map((h) => (
                    <Text key={h.id} style={styles.hoursLine}>
                      {DAY_NAMES[h.day_of_week] ?? `Day ${h.day_of_week}`}:{" "}
                      {h.is_closed
                        ? "Closed"
                        : `${h.open_time?.slice(0, 5)} - ${h.close_time?.slice(0, 5)}`}
                    </Text>
                  ))}
                  {shop.breaks.map((brk) => (
                    <Text key={brk.id} style={styles.breakLine}>
                      Break ({brk.title}): {brk.start_time.slice(0, 5)} - {brk.end_time.slice(0, 5)}
                    </Text>
                  ))}
                </View>
              )}

              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Available Services</Text>
              </View>

              {serviceSections.map((section) => (
                <View key={section.title} style={styles.serviceSection}>
                  <View style={styles.serviceSectionHeader}>
                    <Text style={styles.serviceSectionTitle}>{section.title}</Text>
                    <Text style={styles.serviceSectionCount}>{section.items.length} items</Text>
                  </View>

                  {section.items.map((service) => {
                    const selectedService = selected[service.id] === true;
                    return (
                      <View key={service.id} style={styles.serviceCard}>
                        <View style={styles.serviceIconWrap}>
                          <Ionicons name="construct-outline" size={20} color="#A33622" />
                        </View>

                        <View style={styles.serviceContent}>
                          <View style={styles.serviceTopRow}>
                            <Text style={styles.serviceTitle} numberOfLines={2}>
                              {service.title}
                            </Text>
                            <Text style={styles.servicePrice}>{service.price} EGP</Text>
                          </View>

                          <Text style={styles.serviceDesc} numberOfLines={2}>
                            {service.description || `${service.duration_minutes} min`}
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={[styles.chooseBtn, selectedService && styles.chooseBtnActive]}
                          onPress={() => toggleSelect(service.id)}
                        >
                          {selectedService ? (
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                          ) : (
                            <Text style={styles.chooseBtnText}>Choose</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              ))}
            </>
          )}

          <View style={{ height: 148 }} />
        </RefreshableScrollView>

        {chosenCount > 0 && (
          <View style={styles.floatingCtaWrap}>
            <View style={styles.floatingCtaCard}>
              <View style={styles.floatingCtaInfo}>
                <View style={styles.ctaCountChip}>
                  <Text style={styles.ctaCountText}>{chosenCount}</Text>
                </View>
                <View style={styles.ctaCopyWrap}>
                  <Text style={styles.floatingCtaTitle}>Ready to continue</Text>
                  <Text style={styles.floatingCtaSubtitle}>
                    {selectedItems.reduce((s, i) => s + i.price, 0)} EGP total
                  </Text>
                </View>
              </View>

              <TouchableOpacity style={styles.floatingCtaAction} onPress={handleContinue}>
                <Text style={styles.floatingCtaActionText}>Continue</Text>
                <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#13131B" },
  topGlow: {
    position: "absolute",
    top: -110,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(163, 54, 34, 0.16)",
  },
  content: { paddingHorizontal: 16, paddingTop: 8 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#20202B",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#393944",
  },
  headerTextWrap: { flex: 1, marginHorizontal: 10 },
  headerTitle: { color: "#F6F8FD", fontSize: 22, fontWeight: "800" },
  headerSubtitle: {
    marginTop: 1,
    color: "rgba(246,248,253,0.7)",
    fontSize: 12,
    fontWeight: "600",
  },
  heroCard: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
  },
  heroImage: { width: "100%", height: 170 },
  heroBody: { padding: 12 },
  heroTopRow: { flexDirection: "row", alignItems: "flex-start" },
  shopName: { color: "#F7F8FC", fontSize: 22, fontWeight: "800" },
  locationRow: { marginTop: 4, flexDirection: "row", alignItems: "center" },
  shopLocation: { marginLeft: 4, color: "#AAAAB4", fontSize: 13, fontWeight: "600", flex: 1 },
  shopDesc: { marginTop: 8, color: "#D0D0D8", fontSize: 13, lineHeight: 18 },
  locationButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#302124",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  branchRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  branchChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#292933",
    borderWidth: 1,
    borderColor: "#393944",
  },
  branchChipActive: { backgroundColor: "#A33622", borderColor: "#A33622" },
  branchChipText: { color: "#D0D0D8", fontSize: 12, fontWeight: "700" },
  metaRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: "#302B20",
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  ratingText: { marginLeft: 4, color: "#F5A623", fontSize: 12, fontWeight: "800" },
  selectionChip: {
    borderRadius: 10,
    backgroundColor: "#292933",
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  selectionText: { color: "#D0D0D8", fontSize: 12, fontWeight: "700" },
  hoursCard: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
    padding: 12,
    gap: 4,
  },
  hoursTitle: { color: "#F7F8FC", fontSize: 14, fontWeight: "800", marginBottom: 4 },
  hoursLine: { color: "#AAAAB4", fontSize: 12 },
  breakLine: { color: "#F5A623", fontSize: 12 },
  sectionHeader: { marginTop: 16, marginBottom: 10 },
  sectionTitle: { color: "#F7F8FC", fontSize: 21, fontWeight: "800" },
  serviceSection: { marginBottom: 8 },
  serviceSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  serviceSectionTitle: { color: "#AAAAB4", fontSize: 13, fontWeight: "800" },
  serviceSectionCount: { color: "#777783", fontSize: 11, fontWeight: "600" },
  serviceCard: {
    borderRadius: 16,
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
    padding: 11,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  serviceIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: "#302124",
    alignItems: "center",
    justifyContent: "center",
  },
  serviceContent: { flex: 1, minWidth: 0, marginHorizontal: 10 },
  serviceTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    columnGap: 10,
  },
  serviceTitle: { flex: 1, color: "#F7F8FC", fontSize: 14, fontWeight: "800" },
  servicePrice: { color: "#A33622", fontSize: 12, fontWeight: "800" },
  serviceDesc: { marginTop: 4, color: "#AAAAB4", fontSize: 12, lineHeight: 16 },
  chooseBtn: {
    minWidth: 76,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#292933",
    borderWidth: 1,
    borderColor: "#393944",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  chooseBtnActive: { backgroundColor: "#A33622", borderColor: "#A33622" },
  chooseBtnText: { color: "#D0D0D8", fontSize: 12, fontWeight: "700" },
  floatingCtaWrap: { position: "absolute", left: 16, right: 16, bottom: 108 },
  floatingCtaCard: {
    borderRadius: 18,
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  floatingCtaInfo: { flex: 1, flexDirection: "row", alignItems: "center", marginRight: 10 },
  ctaCountChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#302124",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaCountText: { color: "#A33622", fontSize: 12, fontWeight: "800" },
  ctaCopyWrap: { flex: 1, marginLeft: 9 },
  floatingCtaTitle: { color: "#F7F8FC", fontSize: 13, fontWeight: "800" },
  floatingCtaSubtitle: { marginTop: 2, color: "#AAAAB4", fontSize: 12, fontWeight: "600" },
  floatingCtaAction: {
    height: 40,
    borderRadius: 12,
    backgroundColor: "#A33622",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  floatingCtaActionText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  emptyCard: {
    marginTop: 24,
    borderRadius: 18,
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
    padding: 24,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { color: "#F7F8FC", fontSize: 17, fontWeight: "800" },
  emptySub: { color: "#AAAAB4", fontSize: 13, textAlign: "center" },
  retryBtn: {
    backgroundColor: "#A33622",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
});