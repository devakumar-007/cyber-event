import { Link } from "react-router-dom";
import { ArrowRight, Link2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import Button from "./Button";

export default function Hero({ apiState }) {
  const isOnline = apiState?.status === "online";
  const isDegraded = apiState?.status === "degraded";
  const isChecking = apiState?.status === "loading";

  return (
    <section className="paper-dots relative overflow-hidden border-b border-[#e5e2db] bg-[#faf9f6]">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8">
        {/* Left Copy */}
        <div className="animate-fade-in-up lg:col-span-7">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e5e2db] bg-white px-3.5 py-1.5 text-xs font-medium text-[#3d3b36] shadow-sm">
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline
                  ? "bg-emerald-500"
                  : isChecking || isDegraded
                    ? "bg-amber-500 animate-pulse"
                    : "bg-rose-500"
              }`}
            />
            {isOnline
              ? "FastAPI & MySQL Connected"
              : isDegraded
                ? "FastAPI Online • MySQL Disconnected"
                : isChecking
                  ? "Checking System Status..."
                  : "Backend Offline"}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#141413] sm:text-5xl lg:leading-[1.08]">
            Cybercrime Awareness &amp;{" "}
            <span className="text-[#1d4ed8]">Online Scam Prevention</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#57544d]">
            A clear, trustworthy workspace for spotting phishing traps,
            inspecting suspicious URLs safely, reporting online fraud, and
            practicing cyber hygiene through real-world quiz scenarios.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/report-scam">
              <Button variant="primary" size="lg">
                Report a Scam
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/link-checker">
              <Button variant="secondary" size="lg">
                <Link2 className="h-4 w-4" />
                Check Suspicious Link
              </Button>
            </Link>
          </div>
        </div>

        {/* Right Editorial Dark Contrast Card */}
        <div className="animate-fade-in-up-delay lg:col-span-5">
          <div className="mx-auto max-w-md rounded-2xl border border-[#2b2a26] bg-[#141413] p-6 text-white shadow-[0_20px_50px_-20px_rgba(20,20,19,0.45)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Security Brief
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-stone-200">
                Active Workspace
              </span>
            </div>

            <div className="my-7 flex flex-col items-center text-center">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10">
                <ShieldCheck className="h-11 w-11 text-amber-400" />
              </div>
              <p className="mt-4 text-base font-bold text-white">
                Calm, Proactive Protection
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-stone-400">
                Verify suspicious domains without ever visiting them and keep
                your digital habits sharp.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="flex items-center gap-2.5 text-stone-200">
                  <Lock className="h-4 w-4 text-blue-400" />
                  Awareness Library
                </span>
                <span className="font-semibold text-amber-300">8 Guides</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="flex items-center gap-2.5 text-stone-200">
                  <ShieldAlert className="h-4 w-4 text-amber-400" />
                  Cyber Safety Quiz
                </span>
                <span className="font-semibold text-emerald-300">
                  20 Questions
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
