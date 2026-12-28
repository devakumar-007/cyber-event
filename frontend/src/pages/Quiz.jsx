import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Shuffle,
  Trophy,
  XCircle,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { SelectField } from "../components/FormField";
import { QUIZ_CATEGORIES } from "../data/mockData";
import { extractApiError, fetchQuizQuestions, submitQuiz } from "../services/api";

const OPTION_KEYS = [
  { key: "A", field: "option_a" },
  { key: "B", field: "option_b" },
  { key: "C", field: "option_c" },
  { key: "D", field: "option_d" },
];

const TIMER_OPTIONS = [
  { label: "No Timer", seconds: 0 },
  { label: "3 Minutes", seconds: 180 },
  { label: "5 Minutes", seconds: 300 },
  { label: "10 Minutes", seconds: 600 },
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function Quiz() {
  const [stage, setStage] = useState("setup");
  const [category, setCategory] = useState("");
  const [randomize, setRandomize] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (stage !== "active" || timerSeconds === 0 || remaining <= 0) return;
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [stage, timerSeconds, remaining]);

  const handleStartQuiz = async () => {
    setError(""); setResult(null); setAnswers({}); setCurrentIndex(0); setLoading(true);
    try {
      const fetched = await fetchQuizQuestions(category ? { category, limit: 50 } : { limit: 50 });
      if (!fetched?.length) { setError("No questions found for this category."); return; }
      setQuestions(randomize ? shuffleArray(fetched) : fetched);
      setRemaining(timerSeconds);
      setStage("active");
    } catch (err) {
      setError(extractApiError(err, "Unable to load quiz questions."));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    const payload = questions.filter((q) => answers[q.id]).map((q) => ({ question_id: q.id, selected_option: answers[q.id] }));
    if (payload.length === 0) { setError("Answer at least one question before submitting."); return; }
    setSubmitting(true); setError("");
    try {
      setResult(await submitQuiz(payload));
      setStage("results");
    } catch (err) {
      setError(extractApiError(err, "Failed to submit quiz."));
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  const q = questions[currentIndex];
  const answered = Object.keys(answers).length;
  const pct = questions.length ? Math.round((answered / questions.length) * 100) : 0;

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">Advanced Readiness Lab</p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">Cyber Safety Quiz</h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Randomized categories, configurable timer, server-verified scoring, and post-submission explanations.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-sm text-[#FF7E94]">
          <AlertCircle className="h-5 w-5 shrink-0" /> {error}
        </div>
      )}

      {stage === "setup" && (
        <Card className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A855F7]/40 bg-[#A855F7]/15 text-[#D8B4FE]">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Configure Quiz Session</h2>
              <p className="mt-1 text-sm text-[#9CAAC2]">Correct answers are never exposed before submission.</p>
            </div>
          </div>

          <SelectField id="quiz-category" label="Category" placeholder="All Categories" options={QUIZ_CATEGORIES} value={category} onChange={(e) => setCategory(e.target.value)} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#C8D4EA]">Timer</label>
              <select
                value={timerSeconds}
                onChange={(e) => setTimerSeconds(Number(e.target.value))}
                className="w-full rounded-xl border border-[#9CAAC2]/18 bg-[#0B1326] px-3 py-2.5 text-sm text-white"
              >
                {TIMER_OPTIONS.map((t) => <option key={t.seconds} value={t.seconds}>{t.label}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2.5 pt-6 text-sm text-[#C8D4EA] cursor-pointer">
              <input type="checkbox" checked={randomize} onChange={(e) => setRandomize(e.target.checked)} className="h-4 w-4 accent-[#00D9FF]" />
              <Shuffle className="h-4 w-4 text-[#00D9FF]" /> Randomize Question Order
            </label>
          </div>

          <Button variant="primary" size="lg" loading={loading} onClick={handleStartQuiz}>
            {!loading && <Play className="h-4 w-4" />} Start Quiz
          </Button>
        </Card>
      )}

      {stage === "active" && q && (
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CAAC2]">
              <span>Question {currentIndex + 1} of {questions.length}</span>
              <div className="flex items-center gap-3">
                {timerSeconds > 0 && (
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono font-bold ${remaining < 30 ? "border-[#FF5470]/50 text-[#FF5470]" : "border-[#00D9FF]/40 text-[#00D9FF]"}`}>
                    <Clock className="h-3.5 w-3.5" /> {formatTimer(remaining)}
                  </span>
                )}
                <span className="font-mono text-[#00D9FF]">{answered}/{questions.length} ({pct}%)</span>
              </div>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#111A30]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#635BFF] via-[#A855F7] to-[#00D9FF] transition-all duration-300" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <Card className="p-6 sm:p-8" key={q.id}>
            <span className="rounded-full border border-[#A855F7]/35 bg-[#A855F7]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#D8B4FE]">{q.category}</span>
            <h2 className="mt-4 text-lg font-bold text-white sm:text-xl">{q.question}</h2>
            <div className="mt-6 space-y-2.5">
              {OPTION_KEYS.map(({ key, field }) => {
                const selected = answers[q.id] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: key }))}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition cursor-pointer ${
                      selected
                        ? "border-[#00D9FF] bg-[#00D9FF]/15 text-white shadow-[0_0_16px_-6px_rgba(0,217,255,0.5)]"
                        : "border-[#9CAAC2]/16 bg-[#0B1326]/75 text-[#EAF0FF] hover:border-[#635BFF]/60"
                    }`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${selected ? "bg-[#00D9FF] text-[#080D1B]" : "bg-white/10 text-[#9CAAC2]"}`}>{key}</span>
                    <span>{q[field]}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-7 flex justify-between border-t border-[#9CAAC2]/12 pt-5">
              <Button variant="outline" disabled={currentIndex === 0} onClick={() => setCurrentIndex((i) => i - 1)}>
                <ArrowLeft className="h-4 w-4" /> Prev
              </Button>
              {currentIndex + 1 < questions.length ? (
                <Button variant="primary" onClick={() => setCurrentIndex((i) => i + 1)}>
                  Next <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="accent" loading={submitting} onClick={handleSubmit}>
                  Submit Quiz
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}

      {stage === "results" && result && (
        <div className="space-y-6">
          <Card className="border-[#00D9FF]/35 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]">
              <Trophy className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-white">{result.correct_answers} / {result.total_questions} Correct</h2>
            <p className="cs-gradient-text mt-1 text-5xl font-black">{result.score.toFixed(0)}%</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#9CAAC2]">{result.result_message}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={() => { setStage("setup"); setResult(null); }}>
                <RotateCcw className="h-4 w-4" /> Retry Quiz
              </Button>
              <Link to="/awareness"><Button variant="secondary">Review Lessons</Button></Link>
              <Link to="/profile"><Button variant="outline">View Badges</Button></Link>
            </div>
          </Card>
          <div className="space-y-3">
            {result.results.map((item, i) => (
              <Card key={item.question_id} className={`border p-5 ${item.is_correct ? "border-[#00E5A8]/35" : "border-[#FF5470]/35"}`}>
                <div className="flex items-start gap-3">
                  {item.is_correct ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00E5A8]" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF5470]" />}
                  <div className="text-sm">
                    <p className="text-xs text-[#9CAAC2]">Q{i + 1} &middot; {item.category}</p>
                    <p className="mt-1 font-semibold text-white">{item.question}</p>
                    <p className="mt-2 rounded-lg bg-[#0B1326] p-3 text-xs text-[#C8D4EA]">{item.explanation}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </motion.main>
  );
}
