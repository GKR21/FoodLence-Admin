import React, { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Brand from "../components/Brand";
import LoginArtwork from "../components/LoginArtwork";
import ThemeToggle from "../components/ThemeToggle";
import { getOverview, login, logout } from "../api/admin";
export default function LoginPage({ onLogin, message }) {
  useEffect(() => {
    document.title = "Sign in · FoodLence Admin";
  }, []);
  const [visible, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const notice = error ?? message;
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    let session;
    try {
      const started = Date.now();
      session = await login(fields);
      const expiresAt = started + session.tokens.expires_in * 1000;
      const overview = await getOverview(session.tokens);
      if (Date.now() >= expiresAt)
        throw Object.assign(new Error("Expired session"), { status: 401 });
      onLogin({ ...session, overview, expiresAt });
    } catch (e) {
      if (session) logout(session.tokens).catch(() => {});
      setError(
        session && ![401, 403].includes(e.status)
          ? "Could not load the admin overview. Try signing in again."
          : e.status === 403
            ? "Administrator access required."
            : e.status === 401
              ? session ? "Session expired. Sign in again." : "Check your email and password."
              : e.status === 429
                ? "Too many attempts. Try again shortly."
                : "Unable to sign in. Check your connection or API.",
      );
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <section className="poster">
        <Brand />
        <LoginArtwork />
        <div>
          <small>OPERATIONS CONSOLE</small>
          <h1>Every scan tells a story.</h1>
        </div>
      </section>
      <ThemeToggle />
      <form className="signin" onSubmit={submit}>
        <small>FOODLENCE / ADMIN</small>
        <h1>Welcome back</h1>
        <p>Use your dedicated FoodLence administrator account.</p>
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          name="email"
          maxLength={255}
          autoComplete="username"
          required
        />
        <label htmlFor="password">Password</label>
        <div className="password">
          <input
            id="password"
            name="password"
            maxLength={72}
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {notice && <p role="alert">{notice}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
          <ArrowRight />
        </button>
      </form>
    </main>
  );
}
