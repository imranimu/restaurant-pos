"use client";

import { useEffect, useState } from "react";
import { firstError } from "@/lib/api";
import { useStore } from "./Store";

export default function AuthModal({
  initialMode = "login", onClose, onSuccess,
}: {
  initialMode?: "login" | "register";
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const { login, register, showToast } = useStore();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "register" && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const user =
        mode === "login"
          ? await login(email.trim(), password)
          : await register({
              name: name.trim(), email: email.trim(), phone: phone.trim() || undefined,
              password, password_confirmation: confirm,
            });
      showToast(`Welcome, ${user.name.split(" ")[0]}`);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(firstError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet sheet-narrow" role="dialog" aria-modal="true"
        aria-label={mode === "login" ? "Sign in" : "Create account"}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close">×</button>
        <h3 className="auth-title">{mode === "login" ? "Welcome back" : "Join the table"}</h3>
        <p className="auth-sub">
          {mode === "login"
            ? "Sign in to place your order. Your tray stays exactly as it is."
            : "Create an account to order, track and reorder."}
        </p>
        <form onSubmit={submit} className="auth-form">
          {mode === "register" && (
            <>
              <label className="field">
                <span>Full name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
              </label>
              <label className="field">
                <span>Phone</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" />
              </label>
            </>
          )}
          <label className="field">
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              required minLength={mode === "register" ? 8 : undefined}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </label>
          {mode === "register" && (
            <label className="field">
              <span>Confirm password</span>
              <input
                type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                required autoComplete="new-password"
              />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="auth-switch">
          {mode === "login" ? "New here? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
