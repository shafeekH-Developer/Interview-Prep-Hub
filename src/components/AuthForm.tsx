"use client";

import { FormEvent, useEffect, useState } from "react";

export type User = { id: string; name: string; email: string };

type Mode = "login" | "register" | "verify" | "forgot" | "reset";

const ENDPOINTS: Record<Mode, string> = {
  login: "login",
  register: "register",
  verify: "verify-email",
  forgot: "forgot-password",
  reset: "reset-password",
};

const SUBTITLES: Record<Mode, string> = {
  login: "Log in to see your questions.",
  register: "Create an account to start saving questions.",
  verify: "Verify your email to finish creating your account.",
  forgot: "Enter your email and we will send you a reset code.",
  reset: "Enter the code we sent and choose a new password.",
};

const BUTTON_LABELS: Record<Mode, string> = {
  login: "Log in",
  register: "Create account",
  verify: "Verify email",
  forgot: "Send reset code",
  reset: "Change password",
};

export default function AuthForm({
  onAuthed,
}: {
  onAuthed: (user: User) => void;
}) {
  const [mode, setMode] = useState<Mode>("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Count down the "resend code" wait, one second at a time
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function goTo(next: Mode, message = "") {
    setMode(next);
    setError("");
    setNotice(message);
    setCode("");
  }

  function bodyFor(current: Mode) {
    const email = form.email.trim();
    switch (current) {
      case "register":
        return { name: form.name, email, password: form.password };
      case "verify":
        return { email, code };
      case "forgot":
        return { email };
      case "reset":
        return { email, code, password: form.password };
      default:
        return { email, password: form.password };
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/auth/${ENDPOINTS[mode]}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyFor(mode)),
      });
      const data = await res.json().catch(() => ({}));

      // The account exists but its email is not verified yet
      if (data.needsVerification) {
        if (mode === "login") {
          goTo("verify", "Your email is not verified yet. Click Resend code to get a new code.");
        } else {
          goTo("verify", `We sent a 6-digit code to ${form.email.trim()}.`);
          setCooldown(60);
          if (!res.ok && data.error) setError(data.error);
        }
        return;
      }

      if (!res.ok) throw new Error(data.error || "Something went wrong");

      if (mode === "forgot") {
        goTo("reset", "If that email has an account, we sent a 6-digit code.");
        setForm({ ...form, password: "" });
        setCooldown(60);
        return;
      }

      if (mode === "reset") {
        setForm({ ...form, password: "" });
        goTo("login", "Password changed. Log in with your new password.");
        return;
      }

      // Login and email verification both log the user in
      onAuthed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const url =
        mode === "reset" ? "/api/auth/forgot-password" : "/api/auth/resend-code";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send a new code");
      setNotice("A new code was sent to your email.");
      setCooldown(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send a new code");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-violet-400";

  const showCode = mode === "verify" || mode === "reset";
  const showEmailInput =
    mode === "login" || mode === "register" || mode === "forgot";
  const showPassword =
    mode === "login" || mode === "register" || mode === "reset";

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-3xl font-bold">Interview Prep Hub</h1>
      <p className="mt-1 text-sm text-gray-400">{SUBTITLES[mode]}</p>

      <form
        onSubmit={submit}
        className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5"
      >
        {mode === "register" && (
          <input
            className={inputClass}
            placeholder="Your name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            maxLength={60}
          />
        )}

        {showEmailInput && (
          <input
            className={inputClass}
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        )}

        {showCode && (
          <p className="text-sm text-gray-300">
            Code sent to <span className="font-semibold">{form.email.trim()}</span>
          </p>
        )}

        {showCode && (
          <input
            className={`${inputClass} text-center text-lg tracking-[0.4em]`}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
            minLength={6}
            maxLength={6}
          />
        )}

        {showPassword && (
          <input
            className={inputClass}
            type="password"
            placeholder={
              mode === "reset"
                ? "New password (8 or more characters)"
                : "Password (8 or more characters)"
            }
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            minLength={mode === "register" || mode === "reset" ? 8 : undefined}
          />
        )}

        {notice && <p className="text-sm text-emerald-300">{notice}</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-violet-500 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-400 disabled:opacity-60"
        >
          {busy ? "Please wait..." : BUTTON_LABELS[mode]}
        </button>

        {showCode && (
          <button
            type="button"
            onClick={resend}
            disabled={busy || cooldown > 0}
            className="w-full rounded-lg bg-white/10 px-5 py-2 text-sm text-gray-200 hover:bg-white/15 disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        )}

        {mode === "login" && (
          <p className="text-center text-sm text-gray-400">
            <button
              type="button"
              onClick={() => goTo("forgot")}
              className="text-violet-300 underline"
            >
              Forgot password?
            </button>
          </p>
        )}

        <p className="text-center text-sm text-gray-400">
          {mode === "login" && (
            <>
              New here?{" "}
              <button
                type="button"
                onClick={() => goTo("register")}
                className="text-violet-300 underline"
              >
                Create an account
              </button>
            </>
          )}
          {mode === "register" && (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => goTo("login")}
                className="text-violet-300 underline"
              >
                Log in
              </button>
            </>
          )}
          {(mode === "verify" || mode === "forgot" || mode === "reset") && (
            <button
              type="button"
              onClick={() => goTo("login")}
              className="text-violet-300 underline"
            >
              Back to log in
            </button>
          )}
        </p>
      </form>
    </main>
  );
}