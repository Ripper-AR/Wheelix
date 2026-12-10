import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import RefreshableScrollView from "../components/RefreshableScrollView";
import { supabase } from "@/lib/supabase";

type ServiceItem = {
  id: string;
  title: string;
  price: string;
  icon: keyof typeof Ionicons.glyphMap;
  desc: string;
};

export default function ViewPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ shopId?: string; branchId?: string; serviceId?: string }>();
  const shopId = typeof params.shopId === "string" ? params.shopId : null;
  const requestedBranchId = typeof params.branchId === "string" ? params.branchId : null;
  const requestedServiceId = typeof params.serviceId === "string" ? params.serviceId : null;
  const [shopItem, setShopItem] = useState<{
    id: string;
    name: string;
    location: string;
    rating: number;
    image: number;
    imageUrl: string | null;
    branchId: string;
  } | null>(null);
  const [servicesData, setServicesData] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const chosenCount = useMemo(() => Object.values(selected).filter(Boolean).length, [selected]);
  const displayShop = shopItem ?? {
    id: "",
    name: loading ? "Loading shop…" : "Shop details unavailable",
    location: "",
    rating: 0,
    image: require("../assets/home/2.jpg"),
    imageUrl: null,
    branchId: "",
  };
  const selectedServiceId = Object.keys(selected)[0];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    if (!shopId) {
      setLoadError("Select an approved shop from the service catalogue first.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    void (async () => {
      try {
        const [shopResult, branchesResult, serviceResult] = await Promise.all([
          supabase
            .from("shops")
            .select("id,business_name,logo_url")
            .eq("id", shopId)
            .eq("status", "approved")
            .single(),
          supabase
            .from("shop_branches")
            .select("id,name,address")
            .eq("shop_id", shopId)
            .eq("is_active", true),
          supabase
            .from("services")
            .select("id,name,description,price,branch_id")
            .eq("shop_id", shopId)
            .eq("is_active", true),
        ]);
        if (shopResult.error) throw shopResult.error;
        if (branchesResult.error) throw branchesResult.error;
        if (serviceResult.error) throw serviceResult.error;

        const branch = (branchesResult.data ?? []).find((item) =>
          requestedBranchId ? item.id === requestedBranchId : true,
        );
        if (!branch) throw new Error("This shop has no active branch at the selected location.");
        const serviceRows = (serviceResult.data ?? []).filter((item) =>
          !item.branch_id || item.branch_id === branch.id,
        );
        const serviceItems = serviceRows.map((item) => ({
          id: item.id,
          title: item.name,
          price: `${Number(item.price).toFixed(2)} EGP`,
          icon: "construct-outline" as keyof typeof Ionicons.glyphMap,
          desc: item.description || "Service details are provided by the shop.",
        }));
        if (active) {
          setShopItem({
            id: shopResult.data.id,
            name: shopResult.data.business_name,
            location: branch.address,
            rating: 0,
            image: require("../assets/home/2.jpg"),
            imageUrl: shopResult.data.logo_url,
            branchId: branch.id,
          });
          setServicesData(serviceItems);
          setSelected(requestedServiceId && serviceItems.some((item) => item.id === requestedServiceId)
            ? { [requestedServiceId]: true }
            : {});
        }
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load this shop.");
          setShopItem(null);
          setServicesData([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [requestedBranchId, requestedServiceId, shopId]);

  const serviceSections = [{ title: "Available services", items: servicesData }];

  const openShopLocation = () => {
    if (!shopItem) return;
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shopItem.location)}`;
    Linking.openURL(mapsUrl);
  };

  const toggleSelect = (id: string) => {
    setSelected((previous) => previous[id] ? {} : { [id]: true });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={["#13131B", "#191923", "#25252D"]} style={StyleSheet.absoluteFill} />
      <View style={styles.topGlow} />

      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 20) + 4 : 0,
        }}
      >
        <RefreshableScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.headerRow}>
            <Link href="/home" asChild>
              <Pressable style={styles.headerIconBtn}>
                <Ionicons name="arrow-back" size={20} color="#F7F8FC" />
              </Pressable>
            </Link>

            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>Station Details</Text>
              <Text style={styles.headerSubtitle}>Choose one service to book</Text>
            </View>

            <Link href="/favourite" asChild>
              <Pressable style={styles.headerIconBtn}>
                <Ionicons name="heart-outline" size={20} color="#F7F8FC" />
              </Pressable>
            </Link>
          </View>

          {loading && <ActivityIndicator color="#A33622" />}
          {!loading && loadError && <Text style={styles.loadError}>{loadError}</Text>}

          <View style={styles.heroCard}>
            <Image source={displayShop.imageUrl ? { uri: displayShop.imageUrl } : displayShop.image} style={styles.heroImage} resizeMode="cover" />

            <View style={styles.heroBody}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.shopName}>{displayShop.name}</Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="location-outline" size={14} color="#8D94A5" />
                    <Text style={styles.shopLocation}>{displayShop.location}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={openShopLocation}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${displayShop.location} in Google Maps`}
                >
                  <Ionicons name="navigate-outline" size={19} color="#A33622" />
                </TouchableOpacity>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.ratingChip}>
                  <Ionicons name="star" size={13} color="#F5A623" />
                  <Text style={styles.ratingText}>{displayShop.rating > 0 ? displayShop.rating.toFixed(1) : "New"}</Text>
                </View>

                <View style={styles.selectionChip}>
                  <Text style={styles.selectionText}>{chosenCount} selected</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Available Services</Text>
          </View>

          {serviceSections.map((section) => (
            <View key={section.title} style={styles.serviceSection}>
              <View style={styles.serviceSectionHeader}>
                <Text style={styles.serviceSectionTitle}>{section.title}</Text>
                <Text style={styles.serviceSectionCount}>{section.items.length} services</Text>
              </View>

              {loading ? null : section.items.length === 0 ? (
                <Text style={styles.noServices}>No active services are available at this branch yet.</Text>
              ) : section.items.map((service) => {
                const selectedService = selected[service.id] === true;

                return (
                  <View key={service.id} style={styles.serviceCard}>
                    <View style={styles.serviceIconWrap}>
                      <Ionicons name={service.icon} size={20} color="#A33622" />
                    </View>

                    <View style={styles.serviceContent}>
                      <View style={styles.serviceTopRow}>
                        <Text style={styles.serviceTitle} numberOfLines={2} ellipsizeMode="tail">
                          {service.title}
                        </Text>
                        <Text style={styles.servicePrice}>{service.price}</Text>
                      </View>

                      <Text style={styles.serviceDesc} numberOfLines={2}>
                        {service.desc}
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

          <View style={{ height: 148 }} />
        </RefreshableScrollView>

        {chosenCount > 0 && (
          <View style={styles.floatingCtaWrap}>
            <View style={styles.floatingCtaCard}>
              <View style={styles.floatingCtaInfo}>
                <View style={styles.ctaCountChip}>
                  <Ionicons name="checkmark-done" size={14} color="#A33622" />
                  <Text style={styles.ctaCountText}>{chosenCount}</Text>
                </View>
                <View style={styles.ctaCopyWrap}>
                  <Text style={styles.floatingCtaTitle}>Ready to continue</Text>
                  <Text style={styles.floatingCtaSubtitle}>{chosenCount} service(s) selected</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.floatingCtaAction}
                onPress={() => {
                  if (!displayShop.branchId || !selectedServiceId) {
                    Alert.alert("Choose a service", "Select one active service to continue.");
                    return;
                  }
                  router.push({
                    pathname: "/order",
                    params: { branchId: displayShop.branchId, serviceId: selectedServiceId },
                  });
                }}
              >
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
  safe: {
    flex: 1,
      backgroundColor: "#13131B",
  },
  topGlow: {
    position: "absolute",
    top: -110,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(163, 54, 34, 0.16)",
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
    backgroundColor: "#20202B",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#393944",
  },
  headerTextWrap: {
    flex: 1,
    marginHorizontal: 10,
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
  loadError: {
    color: "#FF9A8D",
    backgroundColor: "rgba(163, 54, 34, 0.18)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  noServices: {
    color: "#AAAAB4",
    paddingVertical: 16,
    textAlign: "center",
  },
  heroCard: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
    shadowColor: "#111326",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  heroImage: {
    width: "100%",
    height: 170,
  },
  heroBody: {
    padding: 12,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  shopName: {
    color: "#F7F8FC",
    fontSize: 22,
    fontWeight: "800",
  },
  locationRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
  },
  shopLocation: {
    marginLeft: 4,
    color: "#AAAAB4",
    fontSize: 13,
    fontWeight: "600",
  },
  locationButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#302124",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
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
  ratingText: {
    marginLeft: 4,
    color: "#F5A623",
    fontSize: 12,
    fontWeight: "800",
  },
  selectionChip: {
    borderRadius: 10,
    backgroundColor: "#292933",
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  selectionText: {
    color: "#D0D0D8",
    fontSize: 12,
    fontWeight: "700",
  },
  sectionHeader: {
    marginTop: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    color: "#F7F8FC",
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  serviceSection: {
    marginBottom: 8,
  },
  serviceSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  serviceSectionTitle: {
    color: "#AAAAB4",
    fontSize: 13,
    fontWeight: "800",
  },
  serviceSectionCount: {
    color: "#777783",
    fontSize: 11,
    fontWeight: "600",
  },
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
  serviceContent: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 10,
  },
  serviceTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    columnGap: 10,
  },
  serviceTitle: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    color: "#F7F8FC",
    fontSize: 14,
    fontWeight: "800",
  },
  servicePrice: {
    minWidth: 56,
    flexShrink: 0,
    color: "#A33622",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "right",
  },
  serviceDesc: {
    marginTop: 4,
    color: "#AAAAB4",
    fontSize: 12,
    lineHeight: 16,
  },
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
  chooseBtnActive: {
    backgroundColor: "#A33622",
    borderColor: "#A33622",
  },
  chooseBtnText: {
    color: "#D0D0D8",
    fontSize: 12,
    fontWeight: "700",
  },
  floatingCtaWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 108,
  },
  floatingCtaCard: {
    borderRadius: 18,
    backgroundColor: "#20202B",
    borderWidth: 1,
    borderColor: "#393944",
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#111326",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 9 },
    elevation: 6,
  },
  floatingCtaInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 10,
  },
  ctaCountChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#302124",
    borderWidth: 1,
    borderColor: "#49302F",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaCountText: {
    marginTop: 1,
    color: "#A33622",
    fontSize: 11,
    fontWeight: "800",
  },
  ctaCopyWrap: {
    flex: 1,
    marginLeft: 9,
  },
  floatingCtaTitle: {
    color: "#F7F8FC",
    fontSize: 13,
    fontWeight: "800",
  },
  floatingCtaSubtitle: {
    marginTop: 2,
    color: "#AAAAB4",
    fontSize: 12,
    fontWeight: "600",
  },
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
  floatingCtaActionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
});
