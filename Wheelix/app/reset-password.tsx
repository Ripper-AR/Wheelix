import { useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const acceptRecoveryUrl = async (url: string | null) => {
      if (!url) return;
      const query = url.includes("#")
        ? url.split("#", 2)[1]
        : url.split("?", 2)[1] ?? "";
      const params = new URLSearchParams(query);
      if (params.get("type") !== "recovery") return;

      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      if (!accessToken || !refreshToken) {
        Alert.alert("Invalid reset link", "Request a new password reset email.");
        return;
      }

      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) {
        Alert.alert("Invalid reset link", error.message);
        return;
      }
      if (active) setReady(true);
    };

    const linkSubscription = Linking.addEventListener("url", ({ url }) => {
      void acceptRecoveryUrl(url);
    });
    void Linking.getInitialURL().then(acceptRecoveryUrl).catch((error: unknown) => {
      Alert.alert(
        "Could not open reset link",
        error instanceof Error ? error.message : "Request a new password reset email.",
      );
    });

    return () => {
      active = false;
      linkSubscription.remove();
    };
  }, []);

  const savePassword = async () => {
    if (password.length < 8) {
      Alert.alert("Password too short", "Use at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      Alert.alert("Passwords do not match", "Enter the same password in both fields.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      Alert.alert("Password updated", "Sign in with your new password.");
      await supabase.auth.signOut();
      router.replace("/login");
    } catch (error) {
      Alert.alert(
        "Could not update password",
        error instanceof Error ? error.message : "Please request a new reset link.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <Text style={styles.title}>Set a new password</Text>
        {!ready ? (
          <>
            <ActivityIndicator color="#A33622" />
            <Text style={styles.message}>Opening and verifying your secure reset link…</Text>
          </>
        ) : (
          <>
            <TextInput
              style={styles.input}
              placeholder="New password"
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
            />
            <TextInput
              style={styles.input}
              placeholder="Confirm new password"
              secureTextEntry
              autoCapitalize="none"
              value={confirmation}
              onChangeText={setConfirmation}
            />
            <Pressable
              style={[styles.button, saving && styles.buttonDisabled]}
              onPress={() => void savePassword()}
              disabled={saving}
            >
              <Text style={styles.buttonText}>{saving ? "Saving…" : "Update password"}</Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, justifyContent: "center", backgroundColor: "#F8F3EF", padding: 24 },
  card: { gap: 14, padding: 22, borderRadius: 20, backgroundColor: "#FFFFFF" },
  title: { color: "#221B18", fontSize: 24, fontWeight: "800", textAlign: "center" },
  message: { color: "#786A63", fontSize: 14, textAlign: "center" },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E9DCD5",
    color: "#221B18",
  },
  button: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#A33622",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
});
