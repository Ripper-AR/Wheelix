import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

const ForgotPass = () => {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleForgotPass = async () => {
    const trimmed = email.trim();
    setEmailError("");
    setStatusMessage("");

    if (!trimmed) {
      setEmailError("Email is required");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setEmailError("Enter a valid email address");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed);
      if (error) {
        setEmailError(error.message);
        return;
      }
      // Generic message so account existence is never revealed
      setStatusMessage("If an account exists for that email, a password reset link has been sent.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "android" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "android" ? 0 : 20}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.content}>
            <Image
              source={require("../assets/logos/FullWheel.png")}
              resizeMode="contain"
              style={styles.logo}
            />

            <Text style={styles.title}>Forgot Password</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#8B0000" style={styles.leftIcon} />
              <TextInput
                placeholder="Email address"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (text.trim() !== "") setEmailError("");
                }}
                style={styles.input}
              />
            </View>
            {emailError !== "" && <Text style={styles.errorText}>{emailError}</Text>}
            {statusMessage !== "" && <Text style={styles.successText}>{statusMessage}</Text>}

            <TouchableOpacity
              style={[styles.loginButton, submitting && { opacity: 0.7 }]}
              onPress={handleForgotPass}
              disabled={submitting}
            >
              <Text style={styles.loginButtonText}>
                {submitting ? "Sending..." : "Send Reset Link"}
              </Text>
            </TouchableOpacity>

            <View style={styles.logContainer}>
              <Text style={styles.logText}>Return to </Text>
              <Link href="/login" asChild>
                <TouchableOpacity onPress={() => router.replace("/login")}>
                  <Text style={styles.logLink}> Login Page</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ForgotPass;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  errorText: { color: "red", fontSize: 12, marginBottom: 15, marginTop: -12, marginLeft: 10 },
  successText: { color: "#15803d", fontSize: 13, marginBottom: 15, marginTop: -10, marginLeft: 6 },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: "center", marginBottom: 55 },
  logo: { width: 300, height: 200, alignSelf: "center", marginBottom: -10 },
  title: { fontSize: 24, fontWeight: "700", textAlign: "center", marginBottom: 40 },
  leftIcon: { marginRight: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    marginBottom: 20,
    paddingHorizontal: 12,
    height: 50,
  },
  input: { flex: 1, height: 50, fontSize: 14, color: "#8B0000" },
  loginButton: {
    backgroundColor: "#8B0000",
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  loginButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  logContainer: { flexDirection: "row", justifyContent: "center" },
  logText: { fontSize: 13, color: "#555" },
  logLink: { fontSize: 13, color: "#8B0000", fontWeight: "600" },
});
