import { Stack } from "expo-router";
import { View, StyleSheet } from "react-native";
import { FavoritesProvider } from "../context/FavoritesContext";
import { CartProvider } from "../context/CartContext";
import PersistentBottomNav from "../components/PersistentBottomNav";

import "./globals.css";

export default function Layout() {
  return (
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#13131B" },
  stack: { flex: 1, backgroundColor: "#13131B" },
});
