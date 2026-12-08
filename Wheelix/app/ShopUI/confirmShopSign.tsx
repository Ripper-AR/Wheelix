import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const CheckMailScreen = ({ navigation }: any) => {
    const router = useRouter();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Mail Icon */}
        <View style={styles.iconContainer}>
          <Ionicons name="mail-outline" size={50} color="#800000" />
        </View>

        {/* Heading */}
        <Text style={styles.heading}>Check your mail</Text>

        {/* Description */}
        <Text style={styles.description}>
          We've sent a verification link to your email address. Please check your inbox.
        </Text>

        {/* Back to Login Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push("./loginShop")} // or navigate to Login
        >
          <Text style={styles.buttonText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default CheckMailScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    paddingHorizontal: 20,
  },
  iconContainer: {
    backgroundColor: "#ffeaea",
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: "#555",
    textAlign: "center",
    marginBottom: 30,
  },
  button: {
    backgroundColor: "#800000",
    paddingVertical: 12,
    paddingHorizontal: 60,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});
