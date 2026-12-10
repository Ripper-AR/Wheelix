import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import AdminSys from "./AdminSys";
import AdminSysLog from "./AdminSysLog";
import { isSupabaseConfigured, supabase } from "./supabase";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authorizedUserId, setAuthorizedUserId] = useState<string | null>(null);
  const [deniedUserId, setDeniedUserId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setAuthError(error.message);
        setSession(data.session);
        setAuthReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAuthError(errorMessage(error));
        setAuthReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const client = supabase;
    const userId = session?.user.id;
    if (!client || !authReady || !userId) return;

    let active = true;
    void (async () => {
      try {
        const { data, error } = await client
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .maybeSingle();
        if (!active) return;
        if (error) {
          setAuthError(`Could not verify admin access: ${error.message}`);
          setDeniedUserId(userId);
          await client.auth.signOut();
          return;
        }
        if (data?.role !== "admin") {
          setAuthError("This account is not authorized to access the admin panel.");
          setDeniedUserId(userId);
          await client.auth.signOut();
          return;
        }
        setAuthError(null);
        setAuthorizedUserId(userId);
      } catch (error: unknown) {
        if (!active) return;
        setAuthError(`Could not verify admin access: ${errorMessage(error)}`);
        setDeniedUserId(userId);
        await client.auth.signOut();
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, session?.user.id]);

  async function signIn(email: string, password: string) {
    if (!supabase) throw new Error("Supabase is not configured.");
    setAuthError(null);
    setDeniedUserId(null);
    setAuthorizedUserId(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }

  async function signOut() {
    if (!supabase) return;
    setAuthError(null);
    setAuthorizedUserId(null);
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  }

  const authStatus = !authReady
    ? "loading"
    : !session
      ? "signed_out"
      : authorizedUserId === session.user.id
        ? "authorized"
        : deniedUserId === session.user.id
          ? "signed_out"
          : "checking";

  if (!isSupabaseConfigured) {
    return (
      <div className="auth">
        <section className="auth-card">
          <h1>Admin setup required</h1>
          <p className="auth-sub">
            Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for
            this build. Never use a Supabase secret key in this app.
          </p>
        </section>
      </div>
    );
  }

  if (authStatus === "loading" || authStatus === "checking") {
    return (
      <div className="auth">
        <section className="auth-card" aria-live="polite">
          <h1>Verifying admin access</h1>
          <p className="auth-sub">Checking your authenticated Wheelix profile.</p>
        </section>
      </div>
    );
  }

  if (authStatus === "authorized" && session) {
    return (
      <AdminSys
        email={session.user.email ?? "Administrator"}
        onLogout={() => void signOut()}
      />
    );
  }

  return <AdminSysLog onLogin={signIn} error={authError} />;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}
