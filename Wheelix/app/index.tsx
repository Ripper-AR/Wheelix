import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function IndexScreen() {
  const [showGetStarted, setShowGetStarted] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const buttonRise = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      setShowGetStarted(true);
      Animated.timing(buttonRise, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }, 1500);

    return () => clearTimeout(timer);
  }, [buttonRise, fadeAnim, logoScale]);

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={["#31405A", "#3F5170", "#576D90"]} style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.topGlow} />
        <View style={styles.bottomGlow} />

        <Animated.View
          style={[
            styles.centerContent,
            { opacity: fadeAnim, transform: [{ scale: logoScale }] },
          ]}
        >
          <Image
            source={require("../assets/logos/FullWheel.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.brandName}>Wheelix</Text>
          <Text style={styles.brandTagline}>Drive care in one smooth experience</Text>
        </Animated.View>

        <View style={styles.bottomWrap}>
          {showGetStarted && (
            <Animated.View style={{ transform: [{ translateY: buttonRise }] }}>
              <Link href="/login" asChild>
                <Pressable style={styles.ctaButton}>
                  <Text style={styles.ctaText}>Get Started</Text>
                </Pressable>
              </Link>
            </Animated.View>
          )}
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#31405A",
  },
  container: {
    flex: 1,
  },
  topGlow: {
    position: "absolute",
    top: -110,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(226, 55, 68, 0.26)",
  },
  bottomGlow: {
    position: "absolute",
    bottom: -140,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  logo: {
    width: 300,
    height: 150,
    marginBottom: 14,
  },
  brandName: {
    fontSize: 36,
    fontWeight: "800",
    color: "#F4F6FC",
    letterSpacing: 0.3,
  },
  brandTagline: {
    marginTop: 10,
    fontSize: 15,
    color: "rgba(230,234,245,0.84)",
    textAlign: "center",
  },
  bottomWrap: {
    minHeight: 130,
    paddingHorizontal: 20,
    paddingBottom: 56,
    justifyContent: "flex-end",
  },
  ctaButton: {
    height: 56,
    borderRadius: 18,
    backgroundColor: "#E23744",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#11121A",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  ctaText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
