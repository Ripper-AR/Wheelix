import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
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
    if (submitting) return;
    Keyboard.dismiss();

    let isValid = true;
    setUsernameError("");
    setPasswordError("");

    const email = username.trim().toLowerCase();
    if (!email) {
      setUsernameError("Email is required");
      isValid = false;
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      setUsernameError("Enter a valid email address");
      isValid = false;
    }
    if (!password) {
      setPasswordError("Password is required");
      isValid = false;
    }
    if (!isValid) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error || !data.user) {
        if (error?.code === "email_not_confirmed") {
          Alert.alert("Confirm your email", "Please confirm your email first, then log in.");
        } else {
          Alert.alert("Login failed", "Incorrect email or password.");
        }
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", data.user.id)
        .maybeSingle();

      router.replace(profile?.onboarding_completed ? "/home" : "/onboarding");
    } catch {
      Alert.alert("Connection Error", "Please check your internet connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={["#13131B", "#191923", "#F3F4F8"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.bgBlob} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.content}>
            <Animated.View
              style={{
                opacity: heroAnim,
                transform: [
                  {
                    translateY: heroAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                ],
              }}
            >
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Sign in to continue with Wheelix</Text>
            </Animated.View>

            <View style={styles.card}>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Email"
                  placeholderTextColor="#9b8d85"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  value={username}
                  onChangeText={(text) => {
                    setUsername(text);
                    if (text.trim()) setUsernameError("");
                  }}
                  style={styles.input}
                />
              </View>
              {!!usernameError && <Text style={styles.errorText}>{usernameError}</Text>}

              <View style={styles.inputContainer}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color="#a33622"
                  style={styles.leftIcon}
                />
                <TextInput
                  placeholder="Password"
                  placeholderTextColor="#9b8d85"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="password"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (text.trim()) setPasswordError("");
                  }}
                  style={[styles.input, styles.passwordInput]}
                />
                <Pressable
                  style={styles.eyeIcon}
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                >
                  <Ionicons name={showPassword ? "eye" : "eye-off"} size={22} color="#a33622" />
                </Pressable>
              </View>
              {!!passwordError && <Text style={styles.errorText}>{passwordError}</Text>}

              <Link href="/forgotpass" asChild>
                <TouchableOpacity disabled={submitting}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </Link>

              <TouchableOpacity
                style={[styles.loginButton, submitting && { opacity: 0.7 }]}
                onPress={handleLogin}
                disabled={submitting}
                activeOpacity={0.9}
              >
                <Text style={styles.loginButtonText}>
                  {submitting ? "Signing in..." : "Login"}
                </Text>
              </TouchableOpacity>

              <View style={styles.signupContainer}>
                <Text style={styles.signupText}>Don&apos;t have an account?</Text>
                <Link href="/signup" asChild>
                  <TouchableOpacity disabled={submitting}>
                    <Text style={styles.signupLink}> Sign Up</Text>
                  </TouchableOpacity>
                </Link>
              </View>

              <View style={styles.signupContainer}>
                <Text style={styles.signupText}>Switch account to shop?</Text>
                <Link href="/ShopUI/loginShop" asChild>
                  <TouchableOpacity disabled={submitting}>
                    <Text style={styles.signupLink}> Shop</Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#101018",
  },
  bgBlob: {
    position: "absolute",
    top: -120,
    right: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(226, 55, 68, 0.18)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#F7F8FC",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    color: "rgba(247,248,252,0.75)",
    textAlign: "center",
    marginBottom: 24,
  },
  card: {
    borderRadius: 24,
    backgroundColor: "#fff",
    padding: 18,
    borderWidth: 1,
    borderColor: "#f0e8e3",
    shadowColor: "#512a21",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  errorText: {
    color: "#c92626",
    fontSize: 12,
    marginBottom: 12,
    marginTop: -6,
    marginLeft: 10,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#faf6f3",
    borderRadius: 14,
    marginBottom: 16,
    paddingHorizontal: 12,
    height: 52,
    borderWidth: 1,
    borderColor: "#efe6e0",
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 15,
    color: "#1e1a18",
  },
  passwordInput: {
    paddingRight: 34,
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
    color: "#a33622",
    textAlign: "right",
    marginBottom: 18,
    fontSize: 13,
    fontWeight: "600",
  },
  loginButton: {
    backgroundColor: "#a33622",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  loginButtonText: {
    color: "#fff8f2",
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
    color: "#786a63",
  },
  signupLink: {
    fontSize: 13,
    color: "#a33622",
    fontWeight: "700",
  },
});