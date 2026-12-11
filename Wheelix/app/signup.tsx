import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { savePendingAvatar } from "@/lib/avatar";
import { supabase } from "@/lib/supabase";

type FormErrors = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
};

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
  const [errors, setErrors] = useState<FormErrors>({});
  const [appearAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(appearAnim, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appearAnim]);

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const pickImage = async () => {
    if (submitting) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Please allow access to your photo library to upload a profile picture."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };

  const handleAvatarPress = () => {
    if (!image) {
      pickImage();
      return;
    }

    Alert.alert("Profile Photo", "What would you like to do?", [
      { text: "Change Photo", onPress: pickImage },
      { text: "Remove Photo", style: "destructive", onPress: () => setImage(null) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleSignup = async () => {
    if (submitting) return;
    Keyboard.dismiss();

    const newErrors: FormErrors = {};
    const normalizedEmail = email.trim().toLowerCase();
    const phoneDigits = phone.replace(/[\s()-]/g, "");

    if (!firstName.trim()) newErrors.firstName = "First name is required";
    if (!lastName.trim()) newErrors.lastName = "Last name is required";

    if (!normalizedEmail) {
      newErrors.email = "Email is required";
    } else if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      newErrors.email = "Enter a valid email address";
    }

    if (!phoneDigits) {
      newErrors.phone = "Phone is required";
    } else if (!/^\+?\d{8,15}$/.test(phoneDigits)) {
      newErrors.phone = "Enter a valid phone number";
    }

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

    if (!confirmPassword) {
      newErrors.confirmPassword = "Confirm your password";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            phone: phoneDigits,
          },
        },
      });

      if (error) {
        const alreadyExists = /already registered|already exists/i.test(error.message);
        Alert.alert(
          "Could not create account",
          alreadyExists
            ? "An account with this email already exists. Try logging in instead."
            : error.message || "Something went wrong. Please try again."
        );
        return;
      }

      if (image) {
        await savePendingAvatar(normalizedEmail, image);
      }

      if (data.session) {
        router.replace("/onboarding");
      } else {
        Alert.alert("Check your email", "We sent you a link to confirm your account.");
        router.replace("/login");
      }
    } catch {
      Alert.alert("Connection Error", "Please check your internet connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={["#fff8f3", "#ffffff"]} style={StyleSheet.absoluteFill} />
      <View style={styles.bgBlob} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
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
                  <TouchableOpacity disabled={submitting}>
                    <Text style={styles.loginLink}> Login</Text>
                  </TouchableOpacity>
                </Link>
              </View>

              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>Join Wheelix and start booking in seconds</Text>

              <Pressable
                style={styles.avatarContainer}
                onPress={handleAvatarPress}
                disabled={submitting}
              >
                {image ? (
                  <>
                    <Image source={{ uri: image }} style={styles.avatarImage} />
                    <View style={styles.editBadge}>
                      <Ionicons name="pencil" size={13} color="#fff" />
                    </View>
                  </>
                ) : (
                  <>
                    <Ionicons name="camera-outline" size={28} color="#a33622" />
                    <Text style={styles.avatarText}>Upload photo</Text>
                  </>
                )}
              </Pressable>

              <View style={styles.row}>
                <View style={styles.halfColumn}>
                  <View
                    style={[
                      styles.inputContainer,
                      errors.firstName && styles.inputContainerError,
                    ]}
                  >
                    <TextInput
                      placeholder="First name"
                      placeholderTextColor="#9b8d85"
                      autoCapitalize="words"
                      textContentType="givenName"
                      value={firstName}
                      onChangeText={(text) => {
                        setFirstName(text);
                        clearError("firstName");
                      }}
                      style={styles.input}
                    />
                  </View>
                  {!!errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}
                </View>

                <View style={styles.halfColumn}>
                  <View
                    style={[
                      styles.inputContainer,
                      errors.lastName && styles.inputContainerError,
                    ]}
                  >
                    <TextInput
                      placeholder="Last name"
                      placeholderTextColor="#9b8d85"
                      autoCapitalize="words"
                      textContentType="familyName"
                      value={lastName}
                      onChangeText={(text) => {
                        setLastName(text);
                        clearError("lastName");
                      }}
                      style={styles.input}
                    />
                  </View>
                  {!!errors.lastName && <Text style={styles.errorText}>{errors.lastName}</Text>}
                </View>
              </View>

              <View style={[styles.inputContainer, errors.email && styles.inputContainerError]}>
                <Ionicons name="mail-outline" size={19} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Email address"
                  placeholderTextColor="#9b8d85"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    clearError("email");
                  }}
                  style={styles.input}
                />
              </View>
              {!!errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

              <View style={[styles.inputContainer, errors.phone && styles.inputContainerError]}>
                <Ionicons name="call-outline" size={19} color="#a33622" style={styles.leftIcon} />
                <TextInput
                  placeholder="Phone number"
                  placeholderTextColor="#9b8d85"
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  value={phone}
                  onChangeText={(text) => {
                    setPhone(text);
                    clearError("phone");
                  }}
                  style={styles.input}
                />
              </View>
              {!!errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}

              <View style={[styles.inputContainer, errors.password && styles.inputContainerError]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={19}
                  color="#a33622"
                  style={styles.leftIcon}
                />
                <TextInput
                  placeholder="Password"
                  placeholderTextColor="#9b8d85"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    clearError("password");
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
              {!!errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

              <View
                style={[
                  styles.inputContainer,
                  errors.confirmPassword && styles.inputContainerError,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={19}
                  color="#a33622"
                  style={styles.leftIcon}
                />
                <TextInput
                  placeholder="Confirm Password"
                  placeholderTextColor="#9b8d85"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    clearError("confirmPassword");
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
              {!!errors.confirmPassword && (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              )}

              <TouchableOpacity
                style={[styles.signupButton, submitting && styles.signupButtonDisabled]}
                onPress={handleSignup}
                disabled={submitting}
                activeOpacity={0.9}
              >
                <Text style={styles.signupButtonText}>
                  {submitting ? "Creating..." : "Sign Up"}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </TouchableWithoutFeedback>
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
  editBadge: {
    position: "absolute",
    bottom: -6,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#a33622",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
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
  inputContainerError: {
    borderColor: "#c92626",
  },
  input: { height: 50, fontSize: 15, color: "#1e1a18", flex: 1 },
  passwordInput: { paddingRight: 34 },
  leftIcon: { marginRight: 8 },
  eyeIcon: { position: "absolute", right: 16, top: 0, bottom: 0, justifyContent: "center" },
  row: { flexDirection: "row", gap: 8 },
  halfColumn: { flex: 1 },
  signupButton: {
    backgroundColor: "#a33622",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
  },
  signupButtonDisabled: {
    opacity: 0.7,
  },
  signupButtonText: { color: "#fff8f2", fontSize: 16, fontWeight: "700", letterSpacing: 0.2 },
  errorText: { color: "#c92626", fontSize: 12, marginBottom: 8, marginTop: -4, marginLeft: 4 },
});