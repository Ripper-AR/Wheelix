import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";
import { createPendingShopApplication, parseShopApplication } from "@/lib/shopApplication";
import DismissKeyboard from "@/components/DismissKeyboard";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const heroAnim = useRef(new Animated.Value(0)).current;
  const router = useRouter();

  useEffect(() => {
    Animated.timing(heroAnim, {
      toValue: 1,
      duration: 560,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [heroAnim]);

  const handleLogin = async () => {
    let isValid = true;
    setAuthError("");
    setUsernameError("");
    setPasswordError("");

    if (!username.trim()) {
      setUsernameError("Username is required");
      isValid = false;
    }

    if (!password.trim()) {
      setPasswordError("Password is required");
      isValid = false;
    }

    if (!isValid) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: username.trim(),
        password,
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not return a signed-in user.");

      const pendingApplication = data.user.user_metadata?.shop_application;
      if (pendingApplication) {
        const application = parseShopApplication(pendingApplication);
        if (!application) throw new Error("The saved shop application is invalid. Please contact support.");
        await createPendingShopApplication(application);
        const { error: metadataError } = await supabase.auth.updateUser({
          data: { shop_application: null },
        });
        if (metadataError) throw metadataError;
        Alert.alert("Application submitted", "Your shop is pending review. We will notify you after approval.");
        router.replace("/home");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      if (profileError) throw profileError;
      if (profile.role !== "shop_owner" && profile.role !== "shop_employee") {
        await supabase.auth.signOut();
        throw new Error("This account does not have an approved shop role.");
      }
      router.replace("/ShopUI/homeShop");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={["#FFF8F3", "#FFFFFF"]} style={StyleSheet.absoluteFill} />
      <View style={styles.bgBlob} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <DismissKeyboard>
          <View style={styles.content}>
            <Animated.View
              style={{
                opacity: heroAnim,
                transform: [
                  {
                    translateY: heroAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [16, 0],
                    }),
                  },
                ],
              }}
            >
              <Image source={require("../../assets/logos/FullWheel.png")} resizeMode="contain" style={styles.logo} />
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Manage your shop account</Text>
            </Animated.View>

            <View style={styles.card}>
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={20} color="#A33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Email address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholderTextColor="#9B8D85"
                  value={username}
                  onChangeText={(text) => {
                    setUsername(text);
                    setAuthError("");
                    if (text.trim()) setUsernameError("");
                  }}
                  style={styles.input}
                />
              </View>
              {!!usernameError && <Text style={styles.errorText}>{usernameError}</Text>}

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color="#A33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Shop Password"
                  placeholderTextColor="#9B8D85"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setAuthError("");
                    if (text.trim()) setPasswordError("");
                  }}
                  style={styles.input}
                />
                <Pressable style={styles.eyeIcon} onPress={() => setShowPassword((prev) => !prev)}>
                  <Ionicons name={showPassword ? "eye" : "eye-off"} size={22} color="#A33622" />
                </Pressable>
              </View>
              {!!passwordError && <Text style={styles.errorText}>{passwordError}</Text>}
              {!!authError && <Text style={styles.errorText} accessibilityRole="alert">{authError}</Text>}

              <Link href="/forgotpass" asChild>
                <TouchableOpacity>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </Link>

              <TouchableOpacity
                style={styles.loginButton}
                onPress={() => void handleLogin()}
                disabled={submitting}
                activeOpacity={0.9}
              >
                <Text style={styles.loginButtonText}>{submitting ? "Signing in..." : "Login"}</Text>
              </TouchableOpacity>

              <View style={styles.signupContainer}>
                <Text style={styles.signupText}>Don&apos;t have an account?</Text>
                <Link href="./signShop" asChild>
                  <TouchableOpacity>
                    <Text style={styles.signupLink}> Sign Up</Text>
                  </TouchableOpacity>
                </Link>
              </View>

              <View style={styles.signupContainer}>
                <Text style={styles.signupText}>Switch account to user?</Text>
                <Link href="../login" asChild>
                  <TouchableOpacity>
                    <Text style={styles.signupLink}> User</Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>
          </View>
        </DismissKeyboard>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8F3",
  },
  bgBlob: {
    position: "absolute",
    top: -150,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(163, 54, 34, 0.12)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  logo: {
    width: 220,
    height: 84,
    alignSelf: "center",
    marginBottom: 6,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#221B18",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 22,
    fontSize: 14,
    color: "#7F716B",
    textAlign: "center",
  },
  card: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderWidth: 1,
    borderColor: "#F0E8E3",
    shadowColor: "#512A21",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  errorText: {
    color: "#C92626",
    fontSize: 12,
    marginBottom: 12,
    marginTop: -6,
    marginLeft: 10,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF6F3",
    borderRadius: 14,
    marginBottom: 16,
    paddingHorizontal: 12,
    height: 54,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 15,
    color: "#1E1A18",
  },
  leftIcon: {
    marginRight: 8,
  },
  eyeIcon: {
    position: "absolute",
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  forgotText: {
    color: "#A33622",
    textAlign: "right",
    marginBottom: 18,
    fontSize: 13,
    fontWeight: "600",
  },
  loginButton: {
    backgroundColor: "#A33622",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  loginButtonText: {
    color: "#FFF8F2",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  signupContainer: {
    flexDirection: "row",
    justifyContent: "center",
  },
  signupText: {
    fontSize: 13,
    color: "#786A63",
  },
  signupLink: {
    fontSize: 13,
    color: "#A33622",
    fontWeight: "700",
  },
});
