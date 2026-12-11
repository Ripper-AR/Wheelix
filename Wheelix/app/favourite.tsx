import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Image,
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
import { useFavorites } from "../context/FavoritesContext";

export default function FavoritesPage() {
  const router = useRouter();
  const { favorites, removeFavorite } = useFavorites();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#13131B", "#191923", "#24242f", "#24252f", "#F3F4F8"]}
        style={StyleSheet.absoluteFill}
      />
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
        >
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={20} color="#171821" />
            </TouchableOpacity>

            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>Favorites</Text>
              <Text style={styles.headerSubtitle}>Review your saved stores</Text>
            </View>

            <Link href="/services" asChild>
              <Pressable style={styles.headerIconBtn}>
                <Ionicons name="search-outline" size={20} color="#171821" />
              </Pressable>
            </Link>
          </View>

          {favorites.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="heart-outline" size={40} color="#E23744" />
              </View>
              <Text style={styles.emptyTitle}>No favorite shops yet</Text>
              <Text style={styles.emptySubtitle}>
                Add stores from the Home or Station Details page and they will appear here instantly.
              </Text>
              <Link href="/services" asChild>
                <TouchableOpacity style={styles.emptyBtn}>
                  <Text style={styles.emptyBtnText}>Browse Stores</Text>
                </TouchableOpacity>
              </Link>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Saved Stores</Text>
                <Text style={styles.sectionCount}>{favorites.length} saved</Text>
              </View>

              {favorites.map((item) => (
                <View key={item.id} style={styles.storeCard}>
                  <Image source={item.image} style={styles.storeImage} />

                  <View style={styles.storeBody}>
                    <View style={styles.storeTopRow}>
                      <Text style={styles.storeName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <TouchableOpacity
                        style={styles.removeBtn}
                        onPress={() => void removeFavorite(item.id)}
                      >
                        <Ionicons name="heart" size={18} color="#E23744" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.locationRow}>
                      <Ionicons name="location-outline" size={13} color="#8D94A5" />
                      <Text style={styles.storeLocation} numberOfLines={1}>
                        {item.location}
                      </Text>
                    </View>

                    <View style={styles.ratingRow}>
                      <View style={styles.ratingChip}>
                        <Ionicons name="star" size={13} color="#F2AF3A" />
                        <Text style={styles.ratingText}>{Number(item.rating).toFixed(1)}</Text>
                      </View>
                    </View>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={styles.viewBtn}
                        onPress={() =>
                          router.push({
                            pathname: "/view",
                            params: item.shopId
                              ? { shopId: item.shopId, branchId: item.id }
                              : undefined,
                          })
                        }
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
    color: "#F6F8FD",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  sectionCount: {
    color: "#AAAAB4",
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
    justifyContent: "flex-end",
  },
  viewBtn: {
    height: 36,
    paddingHorizontal: 14,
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
});