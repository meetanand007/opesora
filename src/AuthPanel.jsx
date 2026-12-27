import { useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { supabase, supabaseReady } from "./supabaseClient";
import { getPasswordPolicyError } from "./passwordPolicy.js";

function getAuthRedirectUrl() {
  if (typeof window === "undefined") return "https://opesora.vercel.app";
  const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return isLocalDevelopment ? window.location.origin : "https://opesora.vercel.app";
}

export default function AuthPanel({ onClose, initialMode = "signin" }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (!supabaseReady) throw new Error("Cloud sign-in is not configured yet. You can keep using demo mode.");

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: getAuthRedirectUrl(),
        });
        if (error) throw error;
        setMessage("If an account exists for this email, a password reset link will arrive shortly. Check your inbox.");
        return;
      }

      if (mode === "recovery") {
        const passwordError = getPasswordPolicyError(password);
        if (passwordError) {
          setMessage(passwordError);
          return;
        }
        if (password !== confirmPassword) {
          setMessage("The passwords do not match. Please try again.");
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword("");
        setConfirmPassword("");
        setMode("recovery-success");
        setMessage("Your password has been updated. You can continue using Opesora.");
        return;
      }

      if (mode === "signup") {
        const passwordError = getPasswordPolicyError(password);
        if (passwordError) {
          setMessage(passwordError);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: getAuthRedirectUrl() },
        });
        if (error) throw error;
        if (data.session) onClose();
        else setMessage("Account created. Check your email to confirm your address, then sign in.");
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

  const isRecovery = mode === "recovery";
  const isSuccess = mode === "recovery-success";
  const title = mode === "signup" ? "Create your space." : mode === "forgot" ? "Reset your password." : isRecovery ? "Choose a new password." : isSuccess ? "You're all set." : "Welcome back.";

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div className="modal-heading">
          <div><span className="eyebrow">YOUR MONEY, YOUR SPACE</span><h2 id="auth-title">{title}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button>
        </div>
        <p className="auth-description">
          {mode === "forgot"
            ? "Enter the email address linked to your Opesora account. We'll send a secure reset link if an account matches."
            : isRecovery
              ? "Choose a strong password with at least 8 characters, including uppercase, lowercase, a number and a symbol."
              : isSuccess
                ? "Your account is secure with its new password."
                : mode === "signup"
                  ? "Create your account with a strong password: at least 8 characters, including uppercase, lowercase, a number and a symbol."
                  : "Sign in to save your expenses securely to your own Opesora account and access them across devices."}
        </p>
        {isSuccess ? (
          <>
            {message && <p className="auth-message" role="status">{message}</p>}
            <button className="primary-button full-button" onClick={onClose}>Continue to Opesora <ArrowUpRight size={16}/></button>
          </>
        ) : (
          <form onSubmit={submit}>
            {mode !== "recovery" && (
              <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></label>
            )}
            {mode !== "forgot" && (
              <label>{isRecovery ? "New password" : "Password"}<input type="password" autoComplete={isRecovery ? "new-password" : mode === "signin" ? "current-password" : "new-password"} minLength={mode === "signin" ? 6 : 8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "signin" ? "Your password" : "8+ characters with a number and symbol"}/></label>
            )}
            {isRecovery && (
              <label>Confirm new password<input type="password" autoComplete="new-password" minLength="8" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter the new password again"/></label>
            )}
            {message && <p className="auth-message" role="status">{message}</p>}
            <button className="primary-button full-button" disabled={busy}>
              {busy ? "Please wait..." : mode === "forgot" ? "Send reset link" : isRecovery ? "Update password" : mode === "signin" ? "Sign in" : "Create account"}
              <ArrowUpRight size={16}/>
            </button>
          </form>
        )}
        {!isSuccess && (
          <div className="auth-switches">
            {mode === "signin" && (
              <>
                <button className="auth-switch" onClick={() => { setMode("forgot"); setMessage(""); }}>Forgot password?</button>
                <button className="auth-switch" onClick={() => { setMode("signup"); setMessage(""); }}>New to Opesora? Create an account</button>
              </>
            )}
            {(mode === "signup" || mode === "forgot") && (
              <button className="auth-switch" onClick={() => { setMode("signin"); setMessage(""); }}>Back to sign in</button>
            )}
          </div>
        )}
        <p className="local-note">Demo mode remains available without an account. Never share your bank password, UPI PIN or OTP.</p>
      </section>
    </div>
  );
}
