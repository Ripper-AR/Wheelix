import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

const pendingKey = (email: string) => `pending_avatar:${email.trim().toLowerCase()}`;

// Called at sign-up: remember the chosen photo on this phone
export async function savePendingAvatar(email: string, uri: string) {
  await AsyncStorage.setItem(pendingKey(email), uri);
}

// Called from the Profile screen: upload the remembered photo (if any)
// and return its public URL
export async function uploadPendingAvatar(userId: string, email: string): Promise<string | null> {
  const key = pendingKey(email);
  const uri = await AsyncStorage.getItem(key);
  if (!uri) return null;

  let bytes: ArrayBuffer;
  try {
    const response = await fetch(uri);
    bytes = await response.arrayBuffer();
  } catch (e) {
    console.log("avatar: could not read the picked photo", e);
    await AsyncStorage.removeItem(key); // file is gone, stop trying
    return null;
  }

  const path = `${userId}/avatar.jpg`;
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, bytes, { contentType: "image/jpeg", upsert: true });

  if (uploadError) {
    console.log("avatar: upload failed", uploadError);
    return null;
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  const url = `${data.publicUrl}?v=${Date.now()}`;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: url })
    .eq("id", userId);

  if (updateError) {
    console.log("avatar: could not save the photo link", updateError);
    return null;
  }

  await AsyncStorage.removeItem(key);
  return url;
}