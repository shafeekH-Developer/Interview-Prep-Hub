"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import AuthForm, { User } from "../components/AuthForm";

type Question = {
  _id: string;
  question: string;
  answer: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  status: "New" | "Learning" | "Confident";
  nextRevision?: string;
};

const STATUSES = ["New", "Learning", "Confident"] as const;
const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

const statusStyle: Record<Question["status"], string> = {
  New: "bg-sky-500/15 text-sky-300",
  Learning: "bg-amber-500/15 text-amber-300",
  Confident: "bg-emerald-500/15 text-emerald-300",
};

// A question is due if it has no revision date yet, or the date is today or earlier
function isDue(q: Question, endOfToday: number) {
  if (!q.nextRevision) return true;
  const time = new Date(q.nextRevision).getTime();
  return Number.isNaN(time) || time <= endOfToday;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [topicFilter, setTopicFilter] = useState("All");
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({
    question: "",
    answer: "",
    topic: "",
    difficulty: "Medium",
  });

  // Check if the visitor is already logged in
  useEffect(() => {
    async function checkLogin() {
      try {
        const res = await fetch("/api/auth/me");
        setUser(res.ok ? await res.json() : null);
      } catch {
        setUser(null);
      } finally {
        setChecking(false);
      }
    }
    checkLogin();
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/questions");
      if (!res.ok) throw new Error("Request failed");
      setQuestions(await res.json());
      setError("");
    } catch {
      setError("Could not load questions. Is the server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      load();
    }
  }, [user, load]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setQuestions([]);
    setTopicFilter("All");
    setShown({});
  }

  async function addQuestion(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setForm({ question: "", answer: "", topic: form.topic, difficulty: "Medium" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(id: string, status: string) {
    await fetch(`/api/questions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function removeQuestion(id: string) {
    if (!window.confirm("Delete this question?")) return;
    await fetch(`/api/questions/${id}`, { method: "DELETE" });
    await load();
  }

  if (checking) {
    return <p className="p-10 text-gray-400">Loading...</p>;
  }

  if (!user) {
    return <AuthForm onAuthed={setUser} />;
  }

  const topics = ["All", ...Array.from(new Set(questions.map((q) => q.topic)))];
  const visible =
    topicFilter === "All"
      ? questions
      : questions.filter((q) => q.topic === topicFilter);

  const endOfToday = new Date().setHours(23, 59, 59, 999);
  const dueToday = questions.filter((q) => isDue(q, endOfToday));

  const inputClass =
    "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-violet-400";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Interview Prep Hub</h1>
          <p className="mt-1 text-sm text-gray-400">
            Save interview questions, write your answers and track what you know.
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="text-gray-300">{user.name}</p>
          <button onClick={logout} className="text-violet-300 underline">
            Log out
          </button>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-violet-400/30 bg-violet-500/10 p-5">
        <h2 className="font-semibold">
          Revise today{" "}
          <span className="text-sm font-normal text-gray-400">
            ({dueToday.length} due)
          </span>
        </h2>
        {!loading && dueToday.length === 0 && (
          <p className="mt-2 text-sm text-gray-300">
            Nothing to revise today. Nice work!
          </p>
        )}
        <div className="mt-3 space-y-3">
          {dueToday.map((q) => (
            <article
              key={q._id}
              className="rounded-xl border border-white/10 bg-black/20 p-4"
            >
              <p className="font-medium">{q.question}</p>
              <p className="mt-1 text-xs text-gray-400">
                {q.topic} · {q.difficulty}
              </p>
              {shown[q._id] && (
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">
                  {q.answer || "No answer saved yet."}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <button
                  onClick={() => setShown({ ...shown, [q._id]: !shown[q._id] })}
                  className="rounded-lg bg-white/10 px-3 py-1 text-gray-200 hover:bg-white/15"
                >
                  {shown[q._id] ? "Hide answer" : "Show answer"}
                </button>
                <button
                  onClick={() => changeStatus(q._id, "Learning")}
                  className="rounded-lg bg-amber-500/20 px-3 py-1 text-amber-300 hover:bg-amber-500/30"
                >
                  Need practice
                </button>
                <button
                  onClick={() => changeStatus(q._id, "Confident")}
                  className="rounded-lg bg-emerald-500/20 px-3 py-1 text-emerald-300 hover:bg-emerald-500/30"
                >
                  Confident
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <form
        onSubmit={addQuestion}
        className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5"
      >
        <h2 className="font-semibold">Add a question</h2>
        <input
          className={inputClass}
          placeholder="Question, e.g. What is a closure?"
          value={form.question}
          onChange={(e) => setForm({ ...form, question: e.target.value })}
          required
          maxLength={500}
        />
        <textarea
          className={inputClass}
          placeholder="Your answer or notes"
          rows={3}
          value={form.answer}
          onChange={(e) => setForm({ ...form, answer: e.target.value })}
          maxLength={5000}
        />
        <div className="flex flex-wrap gap-3">
          <input
            className={`${inputClass} sm:flex-1`}
            placeholder="Topic, e.g. JavaScript"
            value={form.topic}
            onChange={(e) => setForm({ ...form, topic: e.target.value })}
            required
            maxLength={50}
          />
          <select
            className={`${inputClass} sm:w-40`}
            value={form.difficulty}
            onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d} className="text-black">
                {d}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-violet-500 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-400 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Add"}
          </button>
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <div className="mt-8 flex flex-wrap gap-2">
        {topics.map((t) => (
          <button
            key={t}
            onClick={() => setTopicFilter(t)}
            className={`rounded-full px-3 py-1 text-sm ${
              topicFilter === t
                ? "bg-violet-500 text-white"
                : "bg-white/10 text-gray-300 hover:bg-white/15"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {loading && <p className="text-gray-400">Loading...</p>}
        {!loading && visible.length === 0 && (
          <p className="text-gray-400">No questions yet. Add your first one above.</p>
        )}
        {visible.map((q) => (
          <article
            key={q._id}
            className="rounded-2xl border border-white/10 bg-white/5 p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{q.question}</h3>
              <button
                onClick={() => removeQuestion(q._id)}
                className="text-sm text-red-400 hover:text-red-300"
              >
                Delete
              </button>
            </div>
            {q.answer && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">{q.answer}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-2 py-1">{q.topic}</span>
              <span className="rounded-full bg-white/10 px-2 py-1">{q.difficulty}</span>
              <select
                value={q.status}
                onChange={(e) => changeStatus(q._id, e.target.value)}
                className={`rounded-full px-2 py-1 outline-none ${statusStyle[q.status]}`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s} className="text-black">
                    {s}
                  </option>
                ))}
              </select>
              {q.nextRevision && (
                <span className="text-gray-500">
                  Next revision: {new Date(q.nextRevision).toLocaleDateString()}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}