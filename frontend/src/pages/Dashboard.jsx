import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Bot,
  FileSearch2,
  FileWarning,
  Link2,
  ListChecks,
  MailWarning,
  MessageSquareWarning,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import Card from "../components/Card";
import StatCard from "../components/StatCard";
import Button from "../components/Button";
import { SkeletonCard } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { fetchDashboardSummary } from "../services/api";

const QUICK_TOOLS = [
  { label: "Link Checker", to: "/link-checker", icon: Link2 },
  { label: "Email Detector", to: "/email-detector", icon: MailWarning },
  { label: "SMS Detector", to: "/sms-detector", icon: MessageSquareWarning },
  { label: "QR Scanner", to: "/qr-scanner", icon: QrCode },
  { label: "Leakage Scanner", to: "/scanner", icon: FileSearch2 },
  { label: "AI Assistant", to: "/assistant", icon: Bot },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSummary(await fetchDashboardSummary());
    } catch {
      setError("Unable to load live dashboard metrics. Ensure backend and MySQL are running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const latestScore =
    summary?.quiz?.latest_score !== null && summary?.quiz?.latest_score !== undefined
      ? `${Math.round(summary.quiz.latest_score)}%`
      : "—";

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      {/* Hero Banner */}
      <div className="cs-glass relative overflow-hidden rounded-3xl border border-[#635BFF]/30 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[#635BFF]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-64 rounded-full bg-[#00D9FF]/15 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#00D9FF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00E5A8]" />
              Live Command Center
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome back, {user?.full_name || "Analyst"}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-[#9CAAC2]">
              All metrics below are pulled live from your MySQL account records —
              reports, Safe Browsing scans, quiz progress, and checklist completion.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/report-scam">
              <Button variant="primary">
                <FileWarning className="h-4 w-4" /> Report Scam
              </Button>
            </Link>
            <Link to="/alerts">
              <Button variant="secondary">
                <ShieldAlert className="h-4 w-4" /> Scam Alerts
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-sm text-[#FF7E94]">
          {error}
        </div>
      )}

      {/* Quick Access Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {QUICK_TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.to}
              to={tool.to}
              className="flex items-center gap-2.5 rounded-2xl border border-[#9CAAC2]/16 bg-[#141E35]/80 px-4 py-3 text-xs font-semibold text-[#EAF0FF] transition hover:border-[#00D9FF]/50 hover:text-[#00D9FF]"
            >
              <Icon className="h-4 w-4 shrink-0 text-[#00D9FF]" />
              <span className="truncate">{tool.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Live KPI Cards */}
      {loading || !summary ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : (
        <>
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={FileWarning}
              label="Scam Reports"
              value={String(summary.reports.total)}
              change={`${summary.reports.verified_or_resolved} reviewed · ${summary.reports.pending} pending`}
              accent="amber"
            />
            <StatCard
              icon={Link2}
              label="URLs Analyzed"
              value={String(summary.urls_analyzed)}
              change="Google Safe Browsing v5"
              accent="cyan"
            />
            <StatCard
              icon={Trophy}
              label="Latest Quiz Score"
              value={latestScore}
              change={`${summary.quiz.total_attempts} attempt(s) · ${summary.learning.completed_lessons}/${summary.learning.total_lessons} lessons`}
              accent="emerald"
            />
            <StatCard
              icon={ListChecks}
              label="Security Checklist"
              value={`${summary.checklist.percent}%`}
              change={`${summary.checklist.completed}/${summary.checklist.total} tasks complete`}
              accent="purple"
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Common Scam Categories Chart (Real DB Data) */}
            <Card className="p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-white">Your Reported Scam Categories</h2>
                  <p className="text-xs text-[#9CAAC2]">Real counts from your submitted reports</p>
                </div>
                <span className="rounded-full border border-[#00E5A8]/35 bg-[#00E5A8]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#00E5A8]">
                  Live DB
                </span>
              </div>
              {summary.common_categories.length === 0 ? (
                <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#9CAAC2]/20 text-sm text-[#9CAAC2]">
                  No scam reports submitted yet. Counts appear automatically after you file a report.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.common_categories}>
                      <CartesianGrid stroke="rgba(156,170,194,0.1)" strokeDasharray="3 3" />
                      <XAxis dataKey="name" stroke="#9CAAC2" fontSize={11} />
                      <YAxis allowDecimals={false} stroke="#9CAAC2" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#111A30",
                          border: "1px solid rgba(0,217,255,0.3)",
                          borderRadius: "12px",
                          color: "#EAF0FF",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="count" fill="#635BFF" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            {/* Personalized Recommendations */}
            <Card className="p-6 lg:col-span-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Sparkles className="h-4 w-4 text-[#A855F7]" />
                Personalized Recommendations
              </h2>
              <div className="mt-4 space-y-3">
                {summary.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-2.5 rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/75 p-3.5 text-sm text-[#C8D4EA]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00D9FF]" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/checklist"><Button variant="secondary" size="sm">Open Checklist</Button></Link>
                <Link to="/quiz"><Button variant="outline" size="sm">Take Quiz</Button></Link>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recent Scanner Activity */}
            <Card className="p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Recent Scanner Activity</h2>
                <Link to="/link-checker" className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D9FF] hover:underline">
                  Scan Link <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {summary.recent_scans.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#9CAAC2]/20 py-10 text-center text-sm text-[#9CAAC2]">
                  No scans recorded yet. Try the Link Checker, Email Detector, SMS Detector, or QR Scanner!
                </div>
              ) : (
                <div className="divide-y divide-[#9CAAC2]/12">
                  {summary.recent_scans.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-semibold text-white">
                          <span className="mr-2 rounded bg-[#635BFF]/20 px-2 py-0.5 font-mono text-[10px] uppercase text-[#A5A0FF]">
                            {s.scan_type}
                          </span>
                          {s.summary_label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6E7E9B]">
                          {new Date(s.created_at).toLocaleString()}
                        </p>
                      </div>
                      <span className="rounded-full border border-[#9CAAC2]/20 bg-[#0B1326] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#00D9FF]">
                        {s.risk_level} {s.risk_score !== null ? `(${s.risk_score})` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Verified Scam Alerts */}
            <Card className="p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <ShieldAlert className="h-4 w-4 text-[#FF5470]" /> Official Scam Alerts
                </h2>
                <Link to="/alerts" className="text-xs font-semibold text-[#00D9FF] hover:underline">View All</Link>
              </div>
              <div className="space-y-3">
                {summary.recent_alerts.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/75 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold uppercase text-[#FF7E94]">{a.severity}</span>
                      <span className="text-[#6E7E9B]">{a.published_at}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-white">{a.title}</p>
                    <p className="mt-0.5 text-[#9CAAC2]">Source: {a.source_name}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </motion.main>
  );
}
