import { useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { supabase } from "./supabase";

type Props = {
  externalError?: string | null;
  onLoginSuccess: () => void;
};

export default function AdminSysLog({ externalError, onLoginSuccess }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError || !data.user) {
      setSubmitting(false);
      setError(signInError?.message ?? "Invalid email or password.");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      await supabase.auth.signOut();
      setSubmitting(false);
      setError(profileError.message);
      return;
    }

    if (profile?.role !== "admin") {
      await supabase.auth.signOut();
      setSubmitting(false);
      setError("Access denied. Only accounts with the admin role may enter.");
      return;
    }

    setSubmitting(false);
    onLoginSuccess();
  };

  const displayError = error ?? externalError;

  return (
    <div className="auth">
      <div className="auth-card">
        <img className="auth-logo" src="/logo-light.png" alt="Wheelix" />
        <h1>Welcome back</h1>
        <p className="auth-sub">Sign in to the Wheelix admin panel</p>
        <form onSubmit={submit}>
          <div className="input-icon">
            <Mail size={18} />
            <input
              className="input"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={submitting}
            />
          </div>
          <div className="input-icon">
            <Lock size={18} />
            <input
              className="input"
              type={show ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={submitting}
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShow((v) => !v)}
              aria-label="Show or hide password"
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {displayError && (
            <p className="hint" style={{ color: "var(--bad)", marginBottom: 12 }}>
              {displayError}
            </p>
          )}
          <button className="btn big" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="hint">Admin access is verified against your Supabase profile role.</p>
      </div>
    </div>
  );
}
