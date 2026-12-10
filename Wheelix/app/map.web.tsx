import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";

type MapBranch = {
  shopId: string;
  branchId: string;
  serviceId: string;
  shopName: string;
  branchName: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
};

export default function WebMapPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<MapBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [shopsResult, branchesResult, servicesResult] = await Promise.all([
          supabase.from("shops").select("id,business_name").eq("status", "approved"),
          supabase.from("shop_branches").select("id,shop_id,name,address,latitude,longitude").eq("is_active", true),
          supabase.from("services").select("id,shop_id,branch_id").eq("is_active", true),
        ]);
        if (shopsResult.error) throw shopsResult.error;
        if (branchesResult.error) throw branchesResult.error;
        if (servicesResult.error) throw servicesResult.error;

        const shopsById = new Map((shopsResult.data ?? []).map((shop) => [shop.id, shop]));
        const rows = (branchesResult.data ?? []).flatMap((branch) => {
          const shop = shopsById.get(branch.shop_id);
          if (!shop) return [];
          const service = (servicesResult.data ?? []).find((item) =>
            item.shop_id === shop.id && (!item.branch_id || item.branch_id === branch.id),
          );
          if (!service) return [];
          return [{
            shopId: shop.id,
            branchId: branch.id,
            serviceId: service.id,
            shopName: shop.business_name,
            branchName: branch.name,
            address: branch.address,
            latitude: branch.latitude === null ? null : Number(branch.latitude),
            longitude: branch.longitude === null ? null : Number(branch.longitude),
          }];
        });
        if (active) setBranches(rows);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load nearby branches.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={23} color="#F7F8FC" />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Nearby branches</Text>
          <Text style={styles.subtitle}>Locations with active services</Text>
        </View>
        <View style={{ width: 23 }} />
      </View>
      {loading ? (
        <ActivityIndicator size="large" color="#A33622" style={{ marginTop: 40 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : branches.length === 0 ? (
        <Text style={styles.empty}>No approved branches with active services are available yet.</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {branches.map((branch) => (
            <View key={branch.branchId} style={styles.card}>
              <View style={styles.cardHeading}>
                <Ionicons name="location" size={21} color="#A33622" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.shopName}>{branch.shopName}</Text>
                  <Text style={styles.branchName}>{branch.branchName}</Text>
                </View>
              </View>
              <Text style={styles.address}>{branch.address}</Text>
              {branch.latitude !== null && branch.longitude !== null ? (
                <Text style={styles.coordinates}>{branch.latitude.toFixed(5)}, {branch.longitude.toFixed(5)}</Text>
              ) : null}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => void Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      branch.latitude !== null && branch.longitude !== null
                        ? `${branch.latitude},${branch.longitude}`
                        : branch.address,
                    )}`,
                  )}
                >
                  <Text style={styles.secondaryText}>Open map</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => router.push({
                    pathname: "/view",
                    params: { shopId: branch.shopId, branchId: branch.branchId, serviceId: branch.serviceId },
                  })}
                >
                  <Text style={styles.primaryText}>View services</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#13131B" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 18 },
  title: { color: "#F7F8FC", fontSize: 20, fontWeight: "800" },
  subtitle: { color: "#AAAAB4", fontSize: 12, marginTop: 3 },
  list: { padding: 16, paddingTop: 0, gap: 12 },
  card: { backgroundColor: "#20202B", borderColor: "#393944", borderWidth: 1, borderRadius: 16, padding: 15 },
  cardHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  shopName: { color: "#F7F8FC", fontSize: 16, fontWeight: "800" },
  branchName: { color: "#AAAAB4", fontSize: 12, marginTop: 2 },
  address: { color: "#D0D0D8", marginTop: 12 },
  coordinates: { color: "#858591", fontSize: 11, marginTop: 5 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 14 },
  primaryButton: { backgroundColor: "#A33622", paddingHorizontal: 13, paddingVertical: 9, borderRadius: 9 },
  primaryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  secondaryButton: { backgroundColor: "#302124", paddingHorizontal: 13, paddingVertical: 9, borderRadius: 9 },
  secondaryText: { color: "#F1C9BF", fontSize: 12, fontWeight: "800" },
  error: { margin: 18, color: "#FF9A8D", backgroundColor: "#302124", padding: 14, borderRadius: 11 },
  empty: { color: "#AAAAB4", textAlign: "center", margin: 24, padding: 25 },
});
