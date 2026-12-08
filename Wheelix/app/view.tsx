import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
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

type ServiceItem = {
  id: string;
  title: string;
  price: string;
  icon: keyof typeof Ionicons.glyphMap;
  desc: string;
};

const servicesData: ServiceItem[] = [
  { id: "1", title: "Interior Cleaning", price: "150 EGP", icon: "car-outline", desc: "Deep cleaning for seats, carpets, and interior surfaces." },
  { id: "2", title: "Exterior Wash", price: "100 EGP", icon: "car-outline", desc: "A careful exterior wash for a clean, polished finish." },
  { id: "3", title: "Complete Car Wash", price: "230 EGP", icon: "construct-outline", desc: "Interior and exterior cleaning in one convenient package." },
  { id: "4", title: "Express Full Clean", price: "230 EGP", icon: "construct-outline", desc: "A quick refresh for your car's cabin and body." },
  { id: "5", title: "Premium Interior Detail", price: "230 EGP", icon: "construct-outline", desc: "Detailed care for upholstery, trim, and hard-to-reach areas." },
  { id: "6", title: "Premium Exterior Detail", price: "230 EGP", icon: "construct-outline", desc: "A detailed exterior clean for paint, glass, and trim." },
  { id: "8", title: "Full Detailing Package", price: "230 EGP", icon: "construct-outline", desc: "A thorough inside-and-out detailing service." },
  { id: "9", title: "Paint Care Polish", price: "230 EGP", icon: "construct-outline", desc: "Polishing to refresh the look of your vehicle's paint." },
  { id: "10", title: "Seat & Upholstery Clean", price: "230 EGP", icon: "construct-outline", desc: "Focused cleaning for fabric seats and interior upholstery." },
  { id: "11", title: "Wheel & Tire Detail", price: "230 EGP", icon: "construct-outline", desc: "Cleaning and finishing for wheels and tires." },
  { id: "12", title: "Engine Bay Cleaning", price: "230 EGP", icon: "construct-outline", desc: "Careful cleaning of accessible engine bay surfaces." },
  { id: "13", title: "Odor Removal Treatment", price: "230 EGP", icon: "construct-outline", desc: "Freshen the cabin and treat lingering vehicle odors." },
  { id: "14", title: "Leather Conditioning", price: "230 EGP", icon: "construct-outline", desc: "Clean and condition leather seats and trim." },
  { id: "15", title: "Wax & Paint Protection", price: "230 EGP", icon: "construct-outline", desc: "Add a protective wax finish after an exterior clean." },
  { id: "16", title: "Pet Hair Removal", price: "230 EGP", icon: "construct-outline", desc: "Remove pet hair from seats, carpets, and cabin surfaces." },
  { id: "17", title: "Seasonal Deep Clean", price: "230 EGP", icon: "construct-outline", desc: "A deep refresh for your vehicle's interior and exterior." },
];

const serviceSectionTitles = [
  "Everyday Cleaning",
  "Premium Detailing",
  "Interior & Vehicle Care",
  "Protection & Specialty Care",
];

const serviceSections = serviceSectionTitles.map((title, index) => {
  const start = index * 4;
  const end = Math.min(start + 4, servicesData.length);
  return {
    title,
    items: servicesData.slice(start, end),
  };
});

export default function ViewPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const chosenCount = useMemo(() => Object.values(selected).filter(Boolean).length, [selected]);

  const shopItem = {
    id: "1",
    name: "Pak De Station",
    location: "Ahly club, nasr city", // Replace this value with the shop location you want to open in Google Maps.
    rating: 5.0,
    image: require("../assets/home/2.jpg"),
  };

  const openShopLocation = () => {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shopItem.location)}`;
    Linking.openURL(mapsUrl);
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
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
              <Text style={styles.headerSubtitle}>Choose your wash package</Text>
            </View>

            <Link href="/favourite" asChild>
              <Pressable style={styles.headerIconBtn}>
                <Ionicons name="heart-outline" size={20} color="#F7F8FC" />
              </Pressable>
            </Link>
          </View>

          <View style={styles.heroCard}>
            <Image source={shopItem.image} style={styles.heroImage} resizeMode="cover" />

            <View style={styles.heroBody}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.shopName}>{shopItem.name}</Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="location-outline" size={14} color="#8D94A5" />
                    <Text style={styles.shopLocation}>{shopItem.location}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={openShopLocation}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${shopItem.location} in Google Maps`}
                >
                  <Ionicons name="navigate-outline" size={19} color="#A33622" />
                </TouchableOpacity>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.ratingChip}>
                  <Ionicons name="star" size={13} color="#F5A623" />
                  <Text style={styles.ratingText}>{shopItem.rating.toFixed(1)}</Text>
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

              {section.items.map((service) => {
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

              <TouchableOpacity style={styles.floatingCtaAction} onPress={() => router.push("/cart")}>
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
