import { useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { supabase, supabaseReady } from "./supabaseClient";

export default function AuthPanel({ onClose }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (!supabaseReady) throw new Error("Cloud sign-in is not configured yet. You can keep using demo mode.");
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMessage(data.session ? "Account created. Your Opesora cloud space is ready." : "Account created. Check your email to confirm your address, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        onClose();
      }
    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div className="modal-heading">
          <div><span className="eyebrow">YOUR MONEY, YOUR SPACE</span><h2 id="auth-title">{mode === "signin" ? "Welcome back." : "Create your space."}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button>
        </div>
        <p className="auth-description">Sign in to save your expenses securely to your own Opesora account and access them across devices.</p>
        <form onSubmit={submit}>
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></label>
          <label>Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength="6" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters"/></label>
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="primary-button full-button" disabled={busy}>{busy ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"} <ArrowUpRight size={16}/></button>
        </form>
        <button className="auth-switch" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>{mode === "signin" ? "New to Opesora? Create an account" : "Already have an account? Sign in"}</button>
        <p className="local-note">Demo mode remains available without an account. Never share your bank password, UPI PIN or OTP.</p>
      </section>
    </div>
  );
}
