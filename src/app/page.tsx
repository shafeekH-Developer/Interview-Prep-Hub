"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import AuthForm, { LogoMark, User } from "../components/AuthForm";
import ThemeToggle from "../components/ThemeToggle";
import { TypedText, WindowBar } from "../components/TerminalUI";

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

const statusPill: Record<Question["status"], string> = {
  New: "pill-new",
  Learning: "pill-learning",
  Confident: "pill-confident",
};

const diffTone: Record<Question["difficulty"], string> = {
  Easy: "text-ok",
  Medium: "text-warn",
  Hard: "text-bad",
};

// A question is due if it has no revision date yet, or the date is today or earlier
function isDue(q: Question, endOfToday: number) {
  if (!q.nextRevision) return true;
  const time = new Date(q.nextRevision).getTime();
  return Number.isNaN(time) || time <= endOfToday;
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [value]);

  return <>{display}</>;
}

// A progress bar made of 20 blocks that light up one after another
function SegmentBar({ percent }: { percent: number }) {
  const total = 20;
  const filled = Math.round((percent / 100) * total);
  return (
    <div
      className="mt-3 grid gap-[3px]"
      style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}
    >
      {Array.from({ length: total }).map((_, i) => (
        <motion.span
          key={i}
          className={`seg ${i < filled ? "on" : ""}`}
          initial={{ opacity: 0, scaleY: 0.4 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={{ duration: 0.25, delay: 0.3 + i * 0.03 }}
        />
      ))}
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [topicFilter, setTopicFilter] = useState("All");
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(
    null
  );
  const [savingEdit, setSavingEdit] = useState(false);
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
    setShowForm(false);
    setEditing(null);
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

  async function saveAnswer() {
    if (!editing) return;
    setSavingEdit(true);
    setError("");
    try {
      const res = await fetch(`/api/questions/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: editing.text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save the answer");
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the answer");
    } finally {
      setSavingEdit(false);
    }
  }

  async function removeQuestion(id: string) {
    if (!window.confirm("Delete this question?")) return;
    await fetch(`/api/questions/${id}`, { method: "DELETE" });
    await load();
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-accent text-lg font-bold">
          Loading
          <span className="t-cursor" />
        </p>
      </div>
    );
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
  const confidentCount = questions.filter((q) => q.status === "Confident").length;
  const confidentPercent = questions.length
    ? Math.round((confidentCount / questions.length) * 100)
    : 0;
  const firstName = user.name.split(" ")[0];

  const stats = [
    { label: "Questions", value: questions.length, tone: "" },
    {
      label: "Due today",
      value: dueToday.length,
      tone: dueToday.length ? "text-warn" : "",
    },
    { label: "Topics", value: topics.length - 1, tone: "" },
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LogoMark />
          <span className="font-bold">Interview Prep Hub</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="text-muted hidden text-sm sm:inline">{user.name}</span>
          <button onClick={logout} className="btn-ghost">
            Log out
          </button>
        </div>
      </header>

      {/* Welcome window */}
      <motion.section
        className="term mt-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <WindowBar title="Dashboard" />
        <div className="p-5">
          <p className="min-h-[2.25rem] text-2xl font-bold tracking-tight">
            <TypedText
              key={firstName}
              text={`Welcome back, ${firstName}.`}
              speed={40}
            />
          </p>
          <motion.p
            className="text-muted mt-1 text-sm"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.9 }}
          >
            {dueToday.length > 0
              ? `You have ${dueToday.length} question${
                  dueToday.length === 1 ? "" : "s"
                } to revise today.`
              : "You are all caught up for today."}
          </motion.p>
        </div>
      </motion.section>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            className="t-card p-4"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 + i * 0.07 }}
          >
            <p className="text-muted text-xs">{s.label}</p>
            <p className={`mt-1 text-3xl font-bold ${s.tone}`}>
              <AnimatedNumber value={s.value} />
            </p>
          </motion.div>
        ))}
        <motion.div
          className="t-card p-4"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 + stats.length * 0.07 }}
        >
          <p className="text-muted text-xs">Confident</p>
          <p className="mt-1 text-3xl font-bold">
            <AnimatedNumber value={confidentPercent} />%
          </p>
          <SegmentBar percent={confidentPercent} />
        </motion.div>
      </div>

      {/* Revise today */}
      <section id="revise" className="term mt-8">
        <WindowBar
          title="Revise today"
          right={<span className="chip">{dueToday.length} due</span>}
        />
        <div className="p-4">
          {!loading && dueToday.length === 0 && (
            <p className="text-muted text-sm">
              Nothing due right now. New questions you add will show up here.
            </p>
          )}

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {dueToday.map((q, i) => (
                <motion.article
                  layout
                  key={q._id}
                  className="t-card p-4"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="text-muted text-xs">
                    Question {i + 1} of {dueToday.length} · {q.topic} ·{" "}
                    <span className={diffTone[q.difficulty]}>{q.difficulty}</span>
                  </p>
                  <p className="mt-1 font-bold">{q.question}</p>

                  <AnimatePresence initial={false}>
                    {shown[q._id] && (
                      <motion.div
                        key="answer"
                        className="overflow-hidden"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <p className="answer-block mt-3 whitespace-pre-wrap text-sm">
                          {q.answer || "No answer saved yet."}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        setShown({ ...shown, [q._id]: !shown[q._id] })
                      }
                      className="btn-ghost"
                    >
                      {shown[q._id] ? "Hide answer" : "Show answer"}
                    </button>
                    <button
                      onClick={() => changeStatus(q._id, "Learning")}
                      className="pill pill-learning px-3 py-1.5 hover:brightness-125"
                    >
                      Need practice
                    </button>
                    <button
                      onClick={() => changeStatus(q._id, "Confident")}
                      className="pill pill-confident px-3 py-1.5 hover:brightness-125"
                    >
                      Confident
                    </button>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Add a question */}
      <section id="add" className="mt-8">
        <motion.button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          whileTap={{ scale: 0.97 }}
          className="btn-primary"
        >
          {showForm ? "Close" : "Add a question"}
        </motion.button>

        <AnimatePresence initial={false}>
          {showForm && (
            <motion.form
              key="form"
              onSubmit={addQuestion}
              className="overflow-hidden"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="term mt-4">
                <WindowBar title="Add a question" />
                <div className="space-y-3 p-5">
                  <label className="block">
                    <span className="t-label">Question</span>
                    <input
                      className="field"
                      placeholder="For example: What is a closure?"
                      value={form.question}
                      onChange={(e) =>
                        setForm({ ...form, question: e.target.value })
                      }
                      required
                      maxLength={500}
                    />
                  </label>
                  <label className="block">
                    <span className="t-label">Your answer</span>
                    <textarea
                      className="field"
                      placeholder="Write your answer or notes"
                      rows={3}
                      value={form.answer}
                      onChange={(e) =>
                        setForm({ ...form, answer: e.target.value })
                      }
                      maxLength={5000}
                    />
                  </label>
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="block sm:flex-1">
                      <span className="t-label">Topic</span>
                      <input
                        className="field"
                        placeholder="For example: JavaScript"
                        value={form.topic}
                        onChange={(e) =>
                          setForm({ ...form, topic: e.target.value })
                        }
                        required
                        maxLength={50}
                      />
                    </label>
                    <label className="block sm:w-40">
                      <span className="t-label">Difficulty</span>
                      <select
                        className="field"
                        value={form.difficulty}
                        onChange={(e) =>
                          setForm({ ...form, difficulty: e.target.value })
                        }
                      >
                        {DIFFICULTIES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      {saving ? "Saving..." : "Save question"}
                    </button>
                  </div>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {error && <p className="text-bad mt-4 text-sm">{error}</p>}

      {/* Your questions */}
      <h2 className="mt-8 text-lg font-bold">Your questions</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {topics.map((t) => (
          <button
            key={t}
            onClick={() => setTopicFilter(t)}
            className={`filter-chip ${topicFilter === t ? "active" : ""}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {loading && <p className="text-muted">Loading...</p>}
        {!loading && visible.length === 0 && (
          <p className="text-muted">
            No questions yet. Add your first one above.
          </p>
        )}
        <AnimatePresence initial={false}>
          {visible.map((q) => {
            const isEditing = editing?.id === q._id;
            return (
              <motion.article
                layout
                key={q._id}
                className="t-card p-5"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold">{q.question}</h3>
                  <div className="flex shrink-0 gap-3 text-xs">
                    {!isEditing && (
                      <button
                        onClick={() => setEditing({ id: q._id, text: q.answer })}
                        className="link-accent"
                      >
                        {q.answer ? "Edit answer" : "Add answer"}
                      </button>
                    )}
                    <button
                      onClick={() => removeQuestion(q._id)}
                      className="text-bad hover:opacity-80"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {isEditing && editing ? (
                  <div className="mt-3">
                    <textarea
                      className="field"
                      rows={5}
                      autoFocus
                      maxLength={5000}
                      value={editing.text}
                      onChange={(e) =>
                        setEditing({ id: q._id, text: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                          saveAnswer();
                        }
                        if (e.key === "Escape") setEditing(null);
                      }}
                    />
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button
                        onClick={saveAnswer}
                        disabled={savingEdit}
                        className="btn-primary !py-1.5 text-xs"
                      >
                        {savingEdit ? "Saving..." : "Save answer"}
                      </button>
                      <button
                        onClick={() => setEditing(null)}
                        className="btn-ghost"
                      >
                        Cancel
                      </button>
                      <span className="text-muted ml-auto text-xs">
                        {editing.text.length}/5000 characters · Ctrl+Enter to
                        save · Esc to cancel
                      </span>
                    </div>
                  </div>
                ) : (
                  q.answer && (
                    <p className="answer-block mt-3 whitespace-pre-wrap text-sm">
                      {q.answer}
                    </p>
                  )
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="chip">{q.topic}</span>
                  <span className={`chip ${diffTone[q.difficulty]}`}>
                    {q.difficulty}
                  </span>
                  <select
                    value={q.status}
                    onChange={(e) => changeStatus(q._id, e.target.value)}
                    className={`pill ${statusPill[q.status]}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {q.nextRevision && (
                    <span className="text-muted">
                      Next revision: {new Date(q.nextRevision).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    </main>
  );
}