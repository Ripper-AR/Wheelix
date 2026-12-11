import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import PersistentBottomNav from "../components/PersistentBottomNav";
import { CartProvider } from "../context/CartContext";
import { FavoritesProvider } from "../context/FavoritesContext";

import "./globals.css";

export default function Layout() {
  return (
    <SafeAreaProvider>
      <FavoritesProvider>
        <CartProvider>
          <View style={styles.container}>
            <View style={styles.stack}>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: "#13131B" },
                  animation: "none",
                  gestureEnabled: false,
                }}
              />
            </View>
            <PersistentBottomNav />
          </View>
        </CartProvider>
      </FavoritesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#13131B" },
  stack: { flex: 1, backgroundColor: "#13131B" },
});