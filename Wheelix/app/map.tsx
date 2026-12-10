import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import { supabase } from "@/lib/supabase";

type ServiceTag = {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  chipColor: string;
};

type WashPin = {
  id: string;
  branchId: string;
  name: string;
  location: string;
  description: string;
  image: number;
  imageUrl: string | null;
  services: ServiceTag[];
  coordinate: {
    latitude: number;
    longitude: number;
  };
  rating: number;
};

const IMAGE_POOL = [require("../assets/home/1.jpg"), require("../assets/home/2.jpg")];

const CAIRO_CENTER = {
  latitude: 30.0444,
  longitude: 31.2357,
};

const INITIAL_REGION: Region = {
  ...CAIRO_CENTER,
  latitudeDelta: 0.085,
  longitudeDelta: 0.085,
};

export default function MapScreen() {
  const router = useRouter();
  const [pins, setPins] = useState<WashPin[]>([]);
  const [selectedPin, setSelectedPin] = useState<WashPin | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [shopsResult, branchesResult, servicesResult] = await Promise.all([
        supabase
          .from("shops")
          .select("id,business_name,description,logo_url")
          .eq("status", "approved"),
        supabase
          .from("shop_branches")
          .select("id,shop_id,name,address,latitude,longitude")
          .eq("is_active", true)
          .not("latitude", "is", null)
          .not("longitude", "is", null),
        supabase
          .from("services")
          .select("id,shop_id,branch_id,name,category_id")
          .eq("is_active", true),
      ]);
      if (shopsResult.error) throw shopsResult.error;
      if (branchesResult.error) throw branchesResult.error;
      if (servicesResult.error) throw servicesResult.error;

      const shopsById = new Map((shopsResult.data ?? []).map((shop) => [shop.id, shop]));
      const categoriesResult = await supabase
        .from("service_categories")
        .select("id,name,is_visible")
        .eq("is_visible", true);
      if (categoriesResult.error) throw categoriesResult.error;
      const categoriesById = new Map((categoriesResult.data ?? []).map((category) => [category.id, category]));
      const nextPins = (branchesResult.data ?? []).flatMap((branch, index) => {
        const shop = shopsById.get(branch.shop_id);
        if (!shop) return [];
        const services = (servicesResult.data ?? [])
          .filter((service) =>
            service.shop_id === shop.id &&
            (!service.branch_id || service.branch_id === branch.id) &&
            categoriesById.has(service.category_id),
          )
          .map((service) => ({
            id: service.id,
            title: service.name,
            icon: "car-outline" as keyof typeof Ionicons.glyphMap,
            chipColor: "#E8ECFF",
          }));
        if (services.length === 0) return [];
        return [{
          id: shop.id,
          branchId: branch.id,
          name: shop.business_name,
          location: branch.address,
          description: shop.description || "Approved Wheelix service provider.",
          image: IMAGE_POOL[index % IMAGE_POOL.length],
          imageUrl: shop.logo_url,
          services,
          coordinate: {
            latitude: Number(branch.latitude),
            longitude: Number(branch.longitude),
          },
          rating: 0,
        }];
      });
      setPins(nextPins);
      setSelectedPin(null);
      setSelectedServiceId(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load map locations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPins();
  }, [loadPins]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <MapView style={styles.map} initialRegion={INITIAL_REGION}>
        {pins.map((pin) => (
          <Marker
            key={pin.id}
            coordinate={pin.coordinate}
            title={pin.name}
            description={`${pin.location} - Rating ${pin.rating} / 5`}
            pinColor="#E23744"
            onPress={() => {
              setSelectedPin(pin);
              setSelectedServiceId(null);
            }}
          />
        ))}
      </MapView>

      <View style={styles.topBar}>
        <Link href="/home" asChild>
          <Pressable style={styles.iconButton}>
            <Ionicons name="arrow-back" size={20} color="#1D1F28" />
          </Pressable>
        </Link>

        <View style={styles.topTextWrap}>
          <Text style={styles.title}>Book a Wash</Text>
          <Text style={styles.subtitle}>Tap any pin to view station details</Text>
        </View>

        <Pressable style={styles.iconButton} onPress={() => void loadPins()} disabled={loading}>
          <Ionicons name="refresh" size={20} color="#1D1F28" />
        </Pressable>
      </View>

      {loading && (
        <View style={styles.statusBanner}>
          <ActivityIndicator color="#A33622" />
          <Text style={styles.statusText}>Loading approved shop locations…</Text>
        </View>
      )}
      {!loading && error && (
        <View style={styles.statusBanner}>
          <Text style={styles.statusText}>{error}</Text>
        </View>
      )}
      {!loading && !error && pins.length === 0 && (
        <View style={styles.statusBanner}>
          <Text style={styles.statusText}>No approved shops with mapped services yet.</Text>
        </View>
      )}

      {selectedPin && (
        <View style={styles.overlay} pointerEvents="box-none">
          <Pressable
            style={styles.overlayBackdrop}
            onPress={() => {
              setSelectedPin(null);
              setSelectedServiceId(null);
            }}
          />

          <View style={styles.popupCard}>
            <Image source={selectedPin.imageUrl ? { uri: selectedPin.imageUrl } : selectedPin.image} style={styles.popupImage} resizeMode="cover" />

            <View style={styles.popupHeader}>
              <Text style={styles.popupTitle}>{selectedPin.name}</Text>
              {selectedPin.rating > 0 ? (
                <View style={styles.ratingWrap}>
                  <Ionicons name="star" size={14} color="#F2AF3A" />
                  <Text style={styles.ratingText}>{selectedPin.rating.toFixed(1)}</Text>
                </View>
              ) : <Text style={styles.ratingText}>New</Text>}
            </View>

            <View style={styles.popupLocationRow}>
              <Ionicons name="location-outline" size={14} color="#9AA0AE" />
              <Text style={styles.popupLocationText}>{selectedPin.location}</Text>
            </View>

            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.popupDescription} numberOfLines={3}>
              {selectedPin.description}
            </Text>

            <Text style={styles.sectionTitle}>Services</Text>
            <View style={styles.servicesRow}>
              {selectedPin.services.map((service) => {
                const isSelected = selectedServiceId === service.id;

                return (
                  <Pressable
                    key={service.id}
                    style={[
                      styles.serviceChip,
                      { backgroundColor: service.chipColor },
                      isSelected && styles.serviceChipSelected,
                    ]}
                    onPress={() => setSelectedServiceId(service.id)}
                  >
                    <Ionicons name={service.icon} size={15} color={isSelected ? "#FFFFFF" : "#5C63A9"} />
                    <Text style={[styles.serviceText, isSelected && styles.serviceTextSelected]}>{service.title}</Text>
                  </Pressable>
                );
              })}
            </View>

            {selectedServiceId ? (
              <Pressable
                style={styles.bookNowButton}
                onPress={() => router.push({
                  pathname: "/order",
                  params: { branchId: selectedPin.branchId, serviceId: selectedServiceId },
                })}
              >
                <Text style={styles.bookNowText}>Book Now</Text>
              </Pressable>
            ) : (
              <Text style={styles.bookHint}>Choose one service to continue</Text>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#EEF1F7",
  },
  statusBanner: {
    position: "absolute",
    top: 96,
    left: 20,
    right: 20,
    zIndex: 5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  statusText: { color: "#494B56", fontSize: 13, textAlign: "center" },
  map: {
    flex: 1,
  },
  topBar: {
    position: "absolute",
    left: 12,
    right: 12,
    top: 12,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderWidth: 1,
    borderColor: "#E1E6F2",
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F4F6FC",
  },
  topTextWrap: {
    flex: 1,
    marginHorizontal: 10,
  },
  title: {
    color: "#161925",
    fontSize: 16,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 2,
    color: "#6B7080",
    fontSize: 12,
    fontWeight: "600",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  overlayBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(12, 15, 25, 0.38)",
  },
  popupCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EBEEF6",
    padding: 12,
    shadowColor: "#12151F",
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  popupImage: {
    width: "100%",
    height: 120,
    borderRadius: 14,
  },
  popupHeader: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  popupTitle: {
    flex: 1,
    color: "#1B1E2A",
    fontSize: 24,
    fontWeight: "800",
    paddingRight: 10,
  },
  ratingWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF8EA",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ratingText: {
    marginLeft: 4,
    color: "#A06B06",
    fontSize: 13,
    fontWeight: "800",
  },
  popupLocationRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
  },
  popupLocationText: {
    marginLeft: 5,
    color: "#7B8292",
    fontSize: 13,
    fontWeight: "600",
  },
  sectionTitle: {
    marginTop: 10,
    color: "#2C3040",
    fontSize: 13,
    fontWeight: "800",
  },
  popupDescription: {
    marginTop: 4,
    color: "#727A8C",
    fontSize: 12,
    lineHeight: 17,
  },
  servicesRow: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  serviceChip: {
    flex: 1,
    borderRadius: 11,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceChipSelected: {
    backgroundColor: "#E23744",
  },
  serviceText: {
    marginTop: 5,
    color: "#4A5171",
    fontSize: 12,
    fontWeight: "700",
  },
  serviceTextSelected: {
    color: "#FFFFFF",
  },
  bookHint: {
    marginTop: 14,
    textAlign: "center",
    color: "#7B8292",
    fontSize: 12,
    fontWeight: "600",
  },
  bookNowButton: {
    marginTop: 14,
    height: 48,
    borderRadius: 13,
    backgroundColor: "#A20A07",
    alignItems: "center",
    justifyContent: "center",
  },
  bookNowText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
});
