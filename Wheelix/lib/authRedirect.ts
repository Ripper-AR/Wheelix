import * as Linking from "expo-linking";
import { Platform } from "react-native";

export function getAuthRedirectUrl(path: string) {
  const normalizedPath = path.replace(/^\/+/, "");

  if (Platform.OS === "web" && typeof window !== "undefined") {
    return new URL(normalizedPath, `${window.location.origin}/`).toString();
  }

  return Linking.createURL(normalizedPath);
}
