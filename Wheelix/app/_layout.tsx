import { Stack, usePathname, useRouter } from "expo-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Alert, Animated, Easing, Modal, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { FavoritesProvider } from "../context/FavoritesContext";
import PersistentBottomNav from "../components/PersistentBottomNav";
import { supabase } from "../lib/supabase";

import "./globals.css";

export default function Layout() {
  const pathname = usePathname();
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [readyPathname, setReadyPathname] = useState<string | null>(null);
  const pageProgress = useRef(new Animated.Value(1)).current;
  const isExemptRoute =
    pathname === "/" ||
    pathname === "/index" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgotpass" ||
    pathname === "/reset-password" ||
    pathname === "/ShopUI/loginShop" ||
    pathname === "/ShopUI/signShop" ||
    pathname === "/ShopUI/confirmShopSign" ||
    pathname === "/onboarding" ||
    pathname.startsWith("/onboarding/");
  const isLoading = !isExemptRoute && readyPathname !== pathname;

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUserId(session?.user.id ?? null);
      setAuthReady(true);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        Alert.alert("Session error", error.message);
      }
      setUserId(data.session?.user.id ?? null);
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setProfileReady(false);
    setRole(null);
    if (!userId) {
      setProfileReady(true);
      return () => {
        active = false;
      };
    }

    void supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          Alert.alert("Profile unavailable", error.message);
          void supabase.auth.signOut();
          setUserId(null);
          setProfileReady(true);
          return;
        }
        setRole(data.role);
        setProfileReady(true);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    const publicRoutes = [
      "/",
      "/index",
      "/get-started",
      "/login",
      "/signup",
      "/forgotpass",
      "/reset-password",
      "/ShopUI/loginShop",
      "/ShopUI/signShop",
      "/ShopUI/confirmShopSign",
    ];
    if (!authReady || !profileReady || publicRoutes.includes(pathname)) return;
    if (!userId) {
      router.replace(pathname.startsWith("/ShopUI") ? "/ShopUI/loginShop" : "/login");
      return;
    }

    const isShopRoute = pathname.startsWith("/ShopUI/");
    const isShopRole = role === "shop_owner" || role === "shop_employee";
    if (isShopRoute && !isShopRole) {
      router.replace("/home");
    } else if (!isShopRoute && isShopRole) {
      router.replace("/ShopUI/homeShop");
    } else if (role === "admin") {
      router.replace("/login");
    }
  }, [authReady, pathname, profileReady, role, router, userId]);

  useLayoutEffect(() => {
    if (isExemptRoute) {
      setReadyPathname(pathname);
      return;
    }

    if (readyPathname === pathname) return;

    const timer = setTimeout(() => setReadyPathname(pathname), 2500);
    return () => clearTimeout(timer);
  }, [isExemptRoute, pathname, readyPathname]);

  useLayoutEffect(() => {
    pageProgress.stopAnimation();

    if (isLoading) {
      pageProgress.setValue(0);
      return;
    }

    pageProgress.setValue(0);
    const entrance = Animated.timing(pageProgress, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    entrance.start();
    return () => entrance.stop();
  }, [isLoading, pageProgress, pathname]);

  return (
    <FavoritesProvider>
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.stack,
            {
              opacity: pageProgress,
              transform: [{
                translateY: pageProgress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }),
              }],
            },
            isLoading && styles.hiddenStack,
          ]}
          pointerEvents={isLoading ? "none" : "auto"}
        >
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#13131B" },
              animation: "none",
              gestureEnabled: false,
            }}
          />
        </Animated.View>
        <PersistentBottomNav />
        <Modal
          visible={isLoading}
          transparent={false}
          animationType="none"
          presentationStyle="overFullScreen"
          statusBarTranslucent
          navigationBarTranslucent
          onRequestClose={() => {}}
        >
          <View style={styles.loadingScreen}>
            <StatusBar style="light" />
            <LoadingSkeleton />
            <PersistentBottomNav />
          </View>
        </Modal>
      </View>
    </FavoritesProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#13131B" },
  stack: { flex: 1, backgroundColor: "#13131B" },
  hiddenStack: { opacity: 0 },
  loadingScreen: {
    flex: 1,
    backgroundColor: "#13131B",
  },
  skeletonContent: {
    flex: 1,
    paddingTop: 56,
    paddingHorizontal: 20,
  },
  skeletonHeader: {
    height: 72,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },
  skeletonHeaderText: { flex: 1, gap: 9, marginHorizontal: 16 },
  skeletonCircle: { borderRadius: 100, backgroundColor: "#292933" },
  skeletonAvatar: { width: 56, height: 56 },
  skeletonAction: { width: 38, height: 38 },
  skeletonLine: { height: 14, borderRadius: 8, backgroundColor: "#292933" },
  skeletonTitleLine: { width: "76%", height: 18 },
  skeletonSubtitleLine: { width: "48%", height: 12 },
  skeletonBanner: { height: 112, borderRadius: 18, backgroundColor: "#292933", marginBottom: 22 },
  skeletonDivider: { height: StyleSheet.hairlineWidth, backgroundColor: "#393944", marginHorizontal: -20, marginBottom: 12 },
  skeletonRow: { height: 74, flexDirection: "row", alignItems: "center", gap: 16 },
  skeletonRowIcon: { width: 42, height: 42 },
  skeletonRowLine: { width: "62%", height: 15 },
});

function LoadingSkeleton() {
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <View style={styles.skeletonContent}>
      <View style={styles.skeletonHeader}>
        <Animated.View style={[styles.skeletonCircle, styles.skeletonAvatar, { opacity }]} />
        <View style={styles.skeletonHeaderText}>
          <Animated.View style={[styles.skeletonLine, styles.skeletonTitleLine, { opacity }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonSubtitleLine, { opacity }]} />
        </View>
        <Animated.View style={[styles.skeletonCircle, styles.skeletonAction, { opacity }]} />
      </View>
      <Animated.View style={[styles.skeletonBanner, { opacity }]} />
      <View style={styles.skeletonDivider} />
      {Array.from({ length: 8 }, (_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <Animated.View style={[styles.skeletonCircle, styles.skeletonRowIcon, { opacity }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonRowLine, { opacity }]} />
        </View>
      ))}
    </View>
  );
}

