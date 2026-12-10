import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Link, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getAuthRedirectUrl } from "@/lib/authRedirect";
import { savePendingAvatar } from "@/lib/avatar";
import {
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import DismissKeyboard from "@/components/DismissKeyboard";

const Signup = () => {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const appearAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(appearAnim, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appearAnim]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      alert("Permission to access gallery is required");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSignup = async () => {
    Keyboard.dismiss();
    const newErrors: typeof errors = {};

    if (!firstName.trim()) newErrors.firstName = "First name is required";
    if (!lastName.trim()) newErrors.lastName = "Last name is required";

    if (!email.trim()) newErrors.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) newErrors.email = "Enter a valid email address";

    const phoneDigits = phone.replace(/[\s-]/g, "");
    if (!phoneDigits) newErrors.phone = "Phone is required";
    else if (!/^\+?\d{8,15}$/.test(phoneDigits)) newErrors.phone = "Enter a valid phone number";

    if (!password) {
      newErrors.password = "Password is required";
    } else if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      newErrors.password = "Use 8+ characters with upper, lower, a number and a symbol";
    }

    if (!confirmPassword) newErrors.confirmPassword = "Confirm your password";
    else if (password !== confirmPassword) newErrors.confirmPassword = "Passwords do not match";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl("login"),
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phoneDigits,
        },
      },
    });
    setSubmitting(false);

    if (error) {
      Alert.alert("Could not create account", "If you already registered, try logging in instead.");
      return;
    }
    // Remember the chosen photo; it is uploaded when the user opens their profile
    if (image) await savePendingAvatar(email.trim(), image);
    if (data.session) {
      router.replace("/onboarding");
    } else {
      Alert.alert("Check your email", "We sent you a link to confirm your account.");
      router.replace("/login");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={["#fff8f3", "#ffffff"]} style={StyleSheet.absoluteFill} />
      <View style={styles.bgBlob} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <DismissKeyboard>
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <Animated.View
              style={[
                styles.card,
                {
                  opacity: appearAnim,
                  transform: [
                    {
                      translateY: appearAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [24, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.loginRow}>
                <Text style={styles.loginText}>Already have an account?</Text>
                <Link href="/login" asChild>
                  <TouchableOpacity>
                    <Text style={styles.loginLink}> Login</Text>
                  </TouchableOpacity>
                </Link>
              </View>

              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>Join Wheelix and start booking in seconds</Text>

              <Pressable style={styles.avatarContainer} onPress={pickImage}>
                {image ? (
                  <Image source={{ uri: image }} style={styles.avatarImage} />
                ) : (
                  <>
                    <Ionicons name="camera-outline" size={28} color="#a33622" />
                    <Text style={styles.avatarText}>Upload photo</Text>
                  </>
                )}
              </Pressable>

              <View style={styles.row}>
                <View style={[styles.inputContainer, styles.halfInput]}>
                  <TextInput
                    placeholder="First name"
                    placeholderTextColor="#9b8d85"
                    value={firstName}
                    onChangeText={setFirstName}
                    style={styles.input}
                  />
                </View>
                <View style={[styles.inputContainer, styles.halfInput]}>
                  <TextInput
                    placeholder="Last name"
                    placeholderTextColor="#9b8d85"
                    value={lastName}
                    onChangeText={setLastName}
                    style={styles.input}
                  />
                </View>
              </View>
              {!!errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}
              {!!errors.lastName && <Text style={styles.errorText}>{errors.lastName}</Text>}

              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={19} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Email address"
                  placeholderTextColor="#9b8d85"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.input}
                />
              </View>
              {!!errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

              <View style={styles.inputContainer}>
                <Ionicons name="call-outline" size={19} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Phone number"
                  placeholderTextColor="#9b8d85"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                  style={styles.input}
                />
              </View>
              {!!errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={19} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Password"
                  placeholderTextColor="#9b8d85"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  style={styles.input}
                />
                <Pressable style={styles.eyeIcon} onPress={() => setShowPassword((prev) => !prev)}>
                  <Ionicons name={showPassword ? "eye" : "eye-off"} size={22} color="#a33622" />
                </Pressable>
              </View>
              {!!errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={19} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Confirm Password"
                  placeholderTextColor="#9b8d85"
                  secureTextEntry={!showPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  style={styles.input}
                />
                <Pressable style={styles.eyeIcon} onPress={() => setShowPassword((prev) => !prev)}>
                  <Ionicons name={showPassword ? "eye" : "eye-off"} size={22} color="#a33622" />
                </Pressable>
              </View>
              {!!errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}

              <TouchableOpacity
                style={styles.signupButton}
                onPress={handleSignup}
                disabled={submitting}
                activeOpacity={0.9}
              >
                <Text style={styles.signupButtonText}>{submitting ? "Creating..." : "Sign Up"}</Text>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </DismissKeyboard>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Signup;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  bgBlob: {
    position: "absolute",
    top: -150,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(163, 54, 34, 0.1)",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    paddingVertical: 26,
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
  loginRow: { flexDirection: "row", justifyContent: "center", marginBottom: 8 },
  loginText: { fontSize: 13, color: "#786a63" },
  loginLink: { fontSize: 13, color: "#a33622", fontWeight: "700" },
  title: { fontSize: 28, fontWeight: "800", textAlign: "center", color: "#221b18" },
  subtitle: { fontSize: 14, color: "#7f716b", textAlign: "center", marginTop: 6, marginBottom: 18 },
  avatarContainer: {
    width: 112,
    height: 112,
    borderRadius: 20,
    backgroundColor: "#faf6f3",
    borderWidth: 1,
    borderColor: "#efe6e0",
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  avatarImage: { width: 112, height: 112, borderRadius: 20 },
  avatarText: { marginTop: 6, fontSize: 12, color: "#a33622", fontWeight: "600" },
  inputContainer: {
    backgroundColor: "#faf6f3",
    borderRadius: 14,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#efe6e0",
  },
  input: { height: 50, fontSize: 15, color: "#1e1a18", flex: 1 },
  leftIcon: { marginRight: 8 },
  eyeIcon: { position: "absolute", right: 16, top: 0, bottom: 0, justifyContent: "center" },
  row: { flexDirection: "row", gap: 8 },
  halfInput: { flex: 1 },
  signupButton: {
    backgroundColor: "#a33622",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
  },
  signupButtonText: { color: "#fff8f2", fontSize: 16, fontWeight: "700", letterSpacing: 0.2 },
  errorText: { color: "#c92626", fontSize: 12, marginBottom: 8, marginTop: -2, marginLeft: 4 },
});