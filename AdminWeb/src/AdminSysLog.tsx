import { useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

type Props = {
  onLogin: (email: string, password: string) => Promise<void>;
  error: string | null;
};

export default function AdminSysLog({ onLogin, error }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    void onLogin(email.trim(), password)
      .catch((loginError: unknown) => {
        setSubmitError(
          loginError instanceof Error
            ? loginError.message
            : "Could not sign in. Please try again.",
        );
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="auth">
      <div className="auth-card">
        <img
          className="auth-logo"
          src={`${import.meta.env.BASE_URL}logo-light.png`}
          alt="Wheelix"
        />
        <h1>Welcome back</h1>
        <p className="auth-sub">Sign in to the Wheelix admin panel</p>
        <form onSubmit={submit}>
          <div className="input-icon">
            <Mail size={18} />
            <input className="input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="input-icon">
            <Lock size={18} />
            <input className="input" type={show ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="eye" onClick={() => setShow((v) => !v)} aria-label="Show or hide password">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button className="btn big" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        {(submitError || error) && (
          <p className="error-message" role="alert">
            {submitError || error}
          </p>
        )}
        <p className="hint">
          Sign in with an assigned Wheelix administrator account.
        </p>
      </div>
    </div>
  );
}