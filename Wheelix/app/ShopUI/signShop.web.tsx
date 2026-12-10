import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { supabase } from "@/lib/supabase";
import {
  createPendingShopApplication,
  createShopApplicationKey,
  type ShopApplication,
} from "@/lib/shopApplication";

export default function ShopSignupWeb() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !address.trim() || password.length < 8) {
      setMessage("Complete all fields. Passwords must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    setMessage(null);
    const application: ShopApplication = {
      applicationKey: createShopApplicationKey(),
      businessName: name.trim(),
      phone: phone.trim(),
      branches: [{ name: "Main branch", address: address.trim(), latitude: null, longitude: null }],
    };
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            display_name: name.trim(),
            phone: phone.trim(),
            shop_application: application,
          },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not create an account.");
      if (data.session) {
        await createPendingShopApplication(application);
        const { error: metadataError } = await supabase.auth.updateUser({
          data: { shop_application: null },
        });
        if (metadataError) throw metadataError;
        Alert.alert("Application submitted", "Your shop is pending review.");
        router.replace("/home");
      } else {
        setMessage("Confirm your email, then sign in through Shop Login to submit this saved application.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit the shop application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Register your shop</Text>
        <Text style={styles.subtitle}>Applications are reviewed before your services become public.</Text>
        <TextInput style={styles.input} placeholder="Shop name" value={name} onChangeText={setName} />
        <TextInput style={styles.input} placeholder="Email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
        <TextInput style={styles.input} placeholder="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <TextInput style={styles.input} placeholder="Branch address" value={address} onChangeText={setAddress} />
        <TextInput style={styles.input} placeholder="Password (8+ characters)" secureTextEntry value={password} onChangeText={setPassword} />
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <TouchableOpacity style={styles.button} disabled={submitting} onPress={() => void submit()}>
          <Text style={styles.buttonText}>{submitting ? "Submitting…" : "Create account & apply"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.replace("/ShopUI/loginShop")}>
          <Text style={styles.link}>Already registered? Shop Login</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFF8F3" },
  content: { width: "100%", maxWidth: 520, alignSelf: "center", padding: 24, gap: 12 },
  title: { color: "#191923", fontSize: 26, fontWeight: "800" },
  subtitle: { color: "#71717D", lineHeight: 20, marginBottom: 8 },
  input: { backgroundColor: "#FFFFFF", color: "#191923", borderWidth: 1, borderColor: "#E9DCD5", borderRadius: 11, padding: 14 },
  button: { backgroundColor: "#A33622", padding: 15, borderRadius: 11, alignItems: "center", marginTop: 4 },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  message: { color: "#8B1E1E", backgroundColor: "#FFE1E1", padding: 12, borderRadius: 9 },
  link: { color: "#A33622", fontWeight: "700", textAlign: "center", padding: 12 },
});
