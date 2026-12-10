import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Image, Platform, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFavorites } from "../context/FavoritesContext";
import RefreshableScrollView from "../components/RefreshableScrollView";

export default function FavoritesPage() {
  const router = useRouter();
  const { favorites, removeFavorite } = useFavorites();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={["#13131B", "#191923", "#24242f", "#24252f","#F3F4F8"]} style={StyleSheet.absoluteFill} />
      <View style={styles.topGlow} />

      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 20) + 4 : 0,
        }}
      >
        <RefreshableScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={20} color="#171821" />
            </TouchableOpacity>

            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>Favorites</Text>
              <Text style={styles.headerSubtitle}>Review your saved stores</Text>
            </View>

            <Pressable style={styles.headerIconBtn} onPress={() => router.push("/home")}>
              <Ionicons name="search-outline" size={20} color="#171821" />
            </Pressable>
          </View>

          {favorites.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="heart-outline" size={40} color="#E23744" />
              </View>
              <Text style={styles.emptyTitle}>No favorite shops yet</Text>
              <Text style={styles.emptySubtitle}>
                Add stores from the View page and they will appear here instantly.
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/home")}>
                <Text style={styles.emptyBtnText}>Browse Stores</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Review Favorite Stores</Text>
                <Text style={styles.sectionCount}>{favorites.length} saved</Text>
              </View>

              {favorites.map((item) => (
                <View key={item.id} style={styles.storeCard}>
                  <Image source={item.imageUrl ? { uri: item.imageUrl } : item.image} style={styles.storeImage} />

                  <View style={styles.storeBody}>
                    <View style={styles.storeTopRow}>
                      <Text style={styles.storeName} numberOfLines={1}>{item.name}</Text>
                      <TouchableOpacity style={styles.removeBtn} onPress={() => removeFavorite(item.id)}>
                        <Ionicons name="heart" size={18} color="#E23744" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.locationRow}>
                      <Ionicons name="location-outline" size={13} color="#8D94A5" />
                      <Text style={styles.storeLocation} numberOfLines={1}>{item.location}</Text>
                    </View>

                    <View style={styles.ratingRow}>
                      <View style={styles.ratingChip}>
                        <Ionicons name="star" size={13} color="#F2AF3A" />
                        <Text style={styles.ratingText}>{item.rating > 0 ? item.rating.toFixed(1) : "New"}</Text>
                      </View>
                    </View>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={styles.reviewBtn}
                        onPress={() => router.push({
                          pathname: "/view",
                          params: {
                            shopId: item.id,
                            ...(item.branchId ? { branchId: item.branchId } : {}),
                            ...(item.serviceId ? { serviceId: item.serviceId } : {}),
                          },
                        })}
                      >
                        <Ionicons name="repeat-outline" size={14} color="#5B6275" />
                        <Text style={styles.reviewBtnText}>Book again</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.viewBtn}
                        onPress={() => router.push({
                          pathname: "/view",
                          params: {
                            shopId: item.id,
                            ...(item.branchId ? { branchId: item.branchId } : {}),
                            ...(item.serviceId ? { serviceId: item.serviceId } : {}),
                          },
                        })}
                      >
                        <Text style={styles.viewBtnText}>View Store</Text>
                        <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </>
          )}

          <View style={{ height: 122 }} />
        </RefreshableScrollView>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#101018",
  },
  topGlow: {
    position: "absolute",
    top: -110,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(226, 55, 68, 0.18)",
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
    backgroundColor: "#F9FAFE",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E7EAF3",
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
  emptyCard: {
    marginTop: 62,
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(246,248,253,0.3)",
  },
  emptyTitle: {
    color: "#F6F8FD",
    fontSize: 22,
    fontWeight: "800",
  },
  emptySubtitle: {
    marginTop: 6,
    color: "rgba(246,248,253,0.8)",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 21,
  },
  emptyBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 13,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#E23744",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  emptyBtnText: {
    color: "#E23744",
    fontSize: 14,
    fontWeight: "800",
  },
  sectionHeader: {
    marginTop: 4,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: "rgb(71, 71, 75)",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  sectionCount: {
    color: "#667085",
    fontSize: 12,
    fontWeight: "700",
  },
  storeCard: {
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAECF3",
    padding: 10,
    flexDirection: "row",
    marginBottom: 10,
  },
  storeImage: {
    width: 86,
    height: 86,
    borderRadius: 12,
  },
  storeBody: {
    flex: 1,
    marginLeft: 10,
  },
  storeTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  storeName: {
    flex: 1,
    color: "#171A24",
    fontSize: 15,
    fontWeight: "800",
    paddingRight: 8,
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1F2",
  },
  locationRow: {
    marginTop: 3,
    flexDirection: "row",
    alignItems: "center",
  },
  storeLocation: {
    marginLeft: 4,
    color: "#7E8596",
    fontSize: 12,
    fontWeight: "600",
  },
  ratingRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 9,
    backgroundColor: "#FFF8EA",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ratingText: {
    marginLeft: 4,
    color: "#8A5E0A",
    fontSize: 12,
    fontWeight: "800",
  },
  actionsRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  reviewBtn: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#E0E4EE",
    backgroundColor: "#F8FAFF",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  reviewBtnText: {
    color: "#5B6275",
    fontSize: 12,
    fontWeight: "700",
  },
  viewBtn: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#E23744",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  viewBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  bottomNavWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 18,
  },
  bottomNav: {
    height: 72,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E8F1",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    shadowColor: "#111326",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  navItem: {
    width: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: {
    marginTop: 3,
    color: "#70737D",
    fontSize: 11,
    fontWeight: "600",
  },
  navLabelActive: {
    color: "#E23744",
  },
  centerWheelWrap: {
    width: 76,
    height: 76,
    marginTop: -24,
    borderRadius: 38,
    backgroundColor: "#11121A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#F4F5FA",
  },
  centerWheel: {
    width: 85,
    height: 85,
  },
});
