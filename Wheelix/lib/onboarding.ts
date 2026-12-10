import { supabase } from "./supabase";

export async function completeOnboarding() {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) {
    console.log("completeOnboarding: no logged-in user");
    return;
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", userId)
    .select("id");

  console.log("completeOnboarding result:", { updated, error });
}