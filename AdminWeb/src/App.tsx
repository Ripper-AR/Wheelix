import { useEffect, useState } from "react";
import AdminSysLog from "./AdminSysLog";
import AdminSys from "./AdminSys";
import { supabase } from "./supabase";

export default function App() {
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyAdminSession = async () => {
    setChecking(true);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user) {
        setEmail(null);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role !== "admin") {
        await supabase.auth.signOut();
        setEmail(null);
        setAuthError("Access denied. Only accounts with the admin role may enter.");
        return;
      }

      setAuthError(null);
      setEmail(session.user.email ?? "admin@wheelix.com");
    } catch (err) {
      await supabase.auth.signOut();
      setEmail(null);
      setAuthError(err instanceof Error ? err.message : "Failed to verify admin session.");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void verifyAdminSession();

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setEmail(null);
        setChecking(false);
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        void verifyAdminSession();
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setEmail(null);
  };

  if (checking) {
    return (
      <div className="auth">
        <div className="auth-card" style={{ textAlign: "center" }}>
          <img className="auth-logo" src="/logo-light.png" alt="Wheelix" />
          <p className="auth-sub">Checking admin session...</p>
        </div>
      </div>
    );
  }

  if (!email) {
    return (
      <AdminSysLog
        externalError={authError}
        onLoginSuccess={() => {
          setAuthError(null);
          void verifyAdminSession();
        }}
      />
    );
  }

  return <AdminSys email={email} onLogout={handleLogout} />;
}
