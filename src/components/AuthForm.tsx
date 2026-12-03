"use client";

import { FormEvent, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TerminalTyper, WindowBar } from "./TerminalUI";
import ThemeToggle from "./ThemeToggle";

export type User = { id: string; name: string; email: string };

type Mode = "login" | "register" | "verify" | "forgot" | "reset";

const ENDPOINTS: Record<Mode, string> = {
  login: "login",
  register: "register",
  verify: "verify-email",
  forgot: "forgot-password",
  reset: "reset-password",
};

const TITLES: Record<Mode, string> = {
  login: "Log in",
  register: "Create your account",
  verify: "Verify your email",
  forgot: "Forgot your password?",
  reset: "Choose a new password",
};

const SUBTITLES: Record<Mode, string> = {
  login: "Log in to see your questions.",
  register: "Create an account to start saving questions.",
  verify: "Enter the code we emailed you to finish creating your account.",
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

const TAGLINES = [
  "Prepare once, interview with confidence.",
  "Revise a little, remember a lot.",
  "Every question is a step closer.",
  "Practise today, celebrate tomorrow.",
];

const FEATURES = [
  "Save questions with your own answers",
  "Spaced revision shows what is due today",
  "Track easy, medium and hard by topic",
  "Private to your account",
];

export function LogoMark() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-2)] text-sm font-bold text-accent">
      IP
    </div>
  );
}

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
          goTo(
            "verify",
            "Your email is not verified yet. Click Resend code to get a new code."
          );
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

  const showCode = mode === "verify" || mode === "reset";
  const showEmailInput =
    mode === "login" || mode === "register" || mode === "forgot";
  const showPassword =
    mode === "login" || mode === "register" || mode === "reset";

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-lg">
        <motion.div
          className="term"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <WindowBar title="Interview Prep Hub" />

          <div className="p-6">
            <div className="flex items-center gap-3">
              <LogoMark />
              <div>
                <p className="font-bold">Interview Prep Hub</p>
                <p className="text-muted text-xs">Save. Revise. Get hired.</p>
              </div>
            </div>

            <p className="mt-5 min-h-[3.5rem] text-xl font-bold leading-snug">
              <TerminalTyper lines={TAGLINES} />
            </p>

            <form onSubmit={submit} className="mt-6">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={mode}
                  className="space-y-4"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <div>
                    <h2 className="text-lg font-bold">{TITLES[mode]}</h2>
                    <p className="text-muted mt-1 text-sm">{SUBTITLES[mode]}</p>
                  </div>

                  {mode === "register" && (
                    <label className="block">
                      <span className="t-label">Name</span>
                      <input
                        className="field"
                        placeholder="Your name"
                        value={form.name}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                        required
                        maxLength={60}
                      />
                    </label>
                  )}

                  {showEmailInput && (
                    <label className="block">
                      <span className="t-label">Email</span>
                      <input
                        className="field"
                        type="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) =>
                          setForm({ ...form, email: e.target.value })
                        }
                        required
                      />
                    </label>
                  )}

                  {showCode && (
                    <p className="text-soft text-sm">
                      Code sent to{" "}
                      <span className="text-accent font-bold">
                        {form.email.trim()}
                      </span>
                    </p>
                  )}

                  {showCode && (
                    <label className="block">
                      <span className="t-label">6-digit code</span>
                      <input
                        className="field text-center text-lg tracking-[0.4em]"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="123456"
                        value={code}
                        onChange={(e) =>
                          setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        required
                        minLength={6}
                        maxLength={6}
                      />
                    </label>
                  )}

                  {showPassword && (
                    <label className="block">
                      <span className="t-label">
                        {mode === "reset" ? "New password" : "Password"}
                      </span>
                      <input
                        className="field"
                        type="password"
                        placeholder="8 or more characters"
                        value={form.password}
                        onChange={(e) =>
                          setForm({ ...form, password: e.target.value })
                        }
                        required
                        minLength={
                          mode === "register" || mode === "reset"
                            ? 8
                            : undefined
                        }
                      />
                    </label>
                  )}

                  {notice && <p className="text-ok text-sm">{notice}</p>}
                  {error && <p className="text-bad text-sm">{error}</p>}

                  <motion.button
                    type="submit"
                    disabled={busy}
                    whileTap={{ scale: 0.97 }}
                    className="btn-primary w-full"
                  >
                    {busy ? "Please wait..." : BUTTON_LABELS[mode]}
                  </motion.button>

                  {showCode && (
                    <button
                      type="button"
                      onClick={resend}
                      disabled={busy || cooldown > 0}
                      className="btn-ghost w-full"
                    >
                      {cooldown > 0
                        ? `Resend code in ${cooldown}s`
                        : "Resend code"}
                    </button>
                  )}

                  {mode === "login" && (
                    <p className="text-muted text-center text-sm">
                      <button
                        type="button"
                        onClick={() => goTo("forgot")}
                        className="link-accent"
                      >
                        Forgot password?
                      </button>
                    </p>
                  )}

                  <p className="text-muted text-center text-sm">
                    {mode === "login" && (
                      <>
                        New here?{" "}
                        <button
                          type="button"
                          onClick={() => goTo("register")}
                          className="link-accent"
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
                          className="link-accent"
                        >
                          Log in
                        </button>
                      </>
                    )}
                    {(mode === "verify" ||
                      mode === "forgot" ||
                      mode === "reset") && (
                      <button
                        type="button"
                        onClick={() => goTo("login")}
                        className="link-accent"
                      >
                        Back to log in
                      </button>
                    )}
                  </p>
                </motion.div>
              </AnimatePresence>
            </form>
          </div>
        </motion.div>

        <ul className="text-muted mt-6 space-y-2 px-1 text-sm">
          {FEATURES.map((text, i) => (
            <motion.li
              key={text}
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.5 + i * 0.12 }}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              {text}
            </motion.li>
          ))}
        </ul>
        <p className="text-muted mt-4 px-1 text-xs">
          Built with Next.js, TypeScript and MongoDB
        </p>
      </div>
    </main>
  );
}