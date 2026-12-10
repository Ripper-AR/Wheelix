import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { Image, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function GetStartedScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={["#FFF8F3", "#FFFFFF"]} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <Image source={require("../assets/logos/DFull.png")} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>Wheelix</Text>
        <Text style={styles.subtitle}>Trusted car care, booked in a few taps.</Text>
        <Link href="/login" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Get started</Text>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  logo: { width: 220, height: 220 },
  title: { color: "#191923", fontSize: 34, fontWeight: "900", marginTop: 6 },
  subtitle: { color: "#71717D", fontSize: 15, textAlign: "center", marginTop: 8, marginBottom: 38 },
  button: { width: "100%", height: 54, borderRadius: 13, backgroundColor: "#A33622", alignItems: "center", justifyContent: "center" },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});
