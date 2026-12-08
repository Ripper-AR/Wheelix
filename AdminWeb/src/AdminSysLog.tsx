import { useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

export default function AdminSysLog({ onLogin }: { onLogin: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onLogin(email.trim());
  };

  return (
    <div className="auth">
      <div className="auth-card">
        <img className="auth-logo" src="/logo-light.png" alt="Wheelix" />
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
          <button className="btn big">Sign in</button>
        </form>
        <p className="hint">Preview mode: any email and password works for now.</p>
      </div>
    </div>
  );
}