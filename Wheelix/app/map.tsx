import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Image,
  StatusBar as NativeStatusBar,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

type ServiceTag = {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  chipColor: string;
};

type WashPin = {
  id: string;
  name: string;
  location: string;
  description: string;
  image: number;
  services: ServiceTag[];
  coordinate: {
    latitude: number;
    longitude: number;
  };
  rating: number;
};

const IMAGE_POOL = [require("../assets/home/1.jpg"), require("../assets/home/2.jpg")];

const STATION_NAMES = [
  "Pak De Station",
  "Auto Shine Pro",
  "Wheelix Clean Hub",
  "Sparkle Drive Center",
  "Prime Foam Station",
  "Rapid Wash Spot",
];

const LOCATIONS = [
  "Zamalek, Cairo",
  "Maadi, Cairo",
  "Nasr City, Cairo",
  "Heliopolis, Cairo",
  "Dokki, Giza",
  "6th of October, Giza",
];

const DESCRIPTIONS = [
  "We focus on careful detailing, interior refresh, and durable exterior shine for daily and family cars.",
  "Fast and consistent cleaning with pro products, paint-safe foam, and quality finishing touches.",
  "A balanced service for commuters with quick turnaround and high attention to interior hygiene.",
  "Professional hand wash and wax packages tailored for city driving and weekend trips.",
];

const SERVICE_SETS: ServiceTag[][] = [
  [
    { id: "interior", title: "Interior", icon: "car-sport-outline", chipColor: "#E8ECFF" },
    { id: "exterior", title: "Exterior", icon: "car-outline", chipColor: "#EAF0FF" },
    { id: "full", title: "Full", icon: "sparkles-outline", chipColor: "#F8EAF4" },
  ],
  [
    { id: "quick", title: "Quick", icon: "flash-outline", chipColor: "#FFF0EC" },
    { id: "premium", title: "Premium", icon: "star-outline", chipColor: "#FFF4D9" },
    { id: "wax", title: "Wax", icon: "color-fill-outline", chipColor: "#E8F7F2" },
  ],
];

const CAIRO_CENTER = {
  latitude: 30.0444,
  longitude: 31.2357,
};

const INITIAL_REGION: Region = {
  ...CAIRO_CENTER,
  latitudeDelta: 0.085,
  longitudeDelta: 0.085,
};

function randomInRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function createRandomPins(count: number): WashPin[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `wash-pin-${index}`,
    name: STATION_NAMES[index % STATION_NAMES.length],
    location: LOCATIONS[index % LOCATIONS.length],
    description: DESCRIPTIONS[index % DESCRIPTIONS.length],
    image: IMAGE_POOL[index % IMAGE_POOL.length],
    services: SERVICE_SETS[index % SERVICE_SETS.length],
    coordinate: {
      latitude: CAIRO_CENTER.latitude + randomInRange(-0.03, 0.03),
      longitude: CAIRO_CENTER.longitude + randomInRange(-0.03, 0.03),
    },
    rating: Number(randomInRange(4.2, 5).toFixed(1)),
  }));
}

export default function MapScreen() {
  const [pins, setPins] = useState<WashPin[]>(() => createRandomPins(8));
  const [selectedPin, setSelectedPin] = useState<WashPin | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const regeneratePins = () => {
    setPins(createRandomPins(8));
    setSelectedPin(null);
    setSelectedServiceId(null);
  };

  const topOffset =
    Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 12 : 12;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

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

      <View style={[styles.topBar, { top: topOffset }]}>
        <Link href="/home" asChild>
          <Pressable style={styles.iconButton}>
            <Ionicons name="arrow-back" size={20} color="#1D1F28" />
          </Pressable>
        </Link>

        <View style={styles.topTextWrap}>
          <Text style={styles.title}>Book a Wash</Text>
          <Text style={styles.subtitle}>Tap any pin to view station details</Text>
        </View>

        <Pressable style={styles.iconButton} onPress={regeneratePins}>
          <Ionicons name="refresh" size={20} color="#1D1F28" />
        </Pressable>
      </View>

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
            <Image source={selectedPin.image} style={styles.popupImage} resizeMode="cover" />

            <View style={styles.popupHeader}>
              <Text style={styles.popupTitle}>{selectedPin.name}</Text>
              <View style={styles.ratingWrap}>
                <Ionicons name="star" size={14} color="#F2AF3A" />
                <Text style={styles.ratingText}>{selectedPin.rating.toFixed(1)}</Text>
              </View>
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
                    <Ionicons
                      name={service.icon}
                      size={15}
                      color={isSelected ? "#FFFFFF" : "#5C63A9"}
                    />
                    <Text
                      style={[styles.serviceText, isSelected && styles.serviceTextSelected]}
                    >
                      {service.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {selectedServiceId ? (
              <Link href="/cart" asChild>
                <Pressable style={styles.bookNowButton}>
                  <Text style={styles.bookNowText}>Book Now</Text>
                </Pressable>
              </Link>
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