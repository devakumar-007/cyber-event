import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  CloudCog,
  FileSearch2,
  FileWarning,
  Fingerprint,
  Link2,
  Lock,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import AnimatedCounter from "../components/AnimatedCounter";
import { useAuth } from "../context/AuthContext";

const HERO_STATS = [
  { label: "Files Analyzed (Demo)", value: 148200, suffix: "+", accent: "text-[#00D9FF]" },
  { label: "PII Patterns Detected", value: 39400, suffix: "+", accent: "text-[#A855F7]" },
  { label: "Heuristic Precision", value: 96.4, decimals: 1, suffix: "%", accent: "text-[#00E5A8]" },
  { label: "Active Protections", value: 12, suffix: " Modules", accent: "text-[#FFB547]" },
];

const FEATURES = [
  {
    icon: FileSearch2,
    title: "Data Leakage Scanner",
    badge: "Forensics",
    description:
      "Inspect logs, CSVs, JSONs, and config files locally inside your browser for exposed emails, API keys, JWTs, and sensitive IDs — with instant masking and downloadable reports.",
    color: "text-[#00D9FF] border-[#00D9FF]/30 bg-[#00D9FF]/10",
  },
  {
    icon: Link2,
    title: "Zero-Network URL Inspector",
    badge: "Threat Intel",
    description:
      "Analyze suspicious links using transparent rule-based heuristics for punycode, raw IPs, shorteners, and urgency keywords without ever opening the URL.",
    color: "text-[#A855F7] border-[#A855F7]/30 bg-[#A855F7]/10",
  },
  {
    icon: CloudCog,
    title: "Cloud & Privacy Telemetry",
    badge: "Analytics",
    description:
      "Monitor security alerts, risk distribution charts, and incident activity from a unified command center powered by Recharts and FastAPI.",
    color: "text-[#635BFF] border-[#635BFF]/35 bg-[#635BFF]/12",
  },
  {
    icon: FileWarning,
    title: "Incident Reporting Workflow",
    badge: "Response",
    description:
      "Document phishing campaigns, UPI traps, and scam phone numbers with role-based admin triage from Pending to Reviewed and Resolved.",
    color: "text-[#FFB547] border-[#FFB547]/30 bg-[#FFB547]/10",
  },
  {
    icon: BookOpenCheck,
    title: "Cyber Awareness Library",
    badge: "Education",
    description:
      "Explore curated digital forensics, password hygiene, UPI safety, and cyber privacy guides managed dynamically via the admin CMS.",
    color: "text-[#00E5A8] border-[#00E5A8]/30 bg-[#00E5A8]/10",
  },
  {
    icon: BrainCircuit,
    title: "Interactive Safety Quiz",
    badge: "Readiness",
    description:
      "Practice 20 realistic threat scenarios with server-side score calculation, anti-cheat answer hiding, and post-submission explanations.",
    color: "text-[#FF6B85] border-[#FF5470]/30 bg-[#FF5470]/10",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Upload,
    title: "Submit a File or URL",
    description:
      "Drop a document into the local Data Leakage Scanner or paste a suspicious URL into the Scam Link Checker.",
  },
  {
    step: "02",
    icon: ScanLine,
    title: "Transparent Heuristic Analysis",
    description:
      "CYBERSHIELD inspects patterns, classifies risk severity, and masks every sensitive token automatically.",
  },
  {
    step: "03",
    icon: Activity,
    title: "Act, Report & Export",
    description:
      "Download a structured audit report, file a scam incident to the triage queue, and track trends in the dashboard.",
  },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080D1B] text-[#EAF0FF]">
      {/* Ambient Background */}
      <div className="cs-grid pointer-events-none fixed inset-0 opacity-60" />
      <div className="cs-orb-a pointer-events-none fixed -left-32 -top-24 h-[520px] w-[520px] rounded-full bg-[#635BFF]/22 blur-[120px]" />
      <div className="cs-orb-b pointer-events-none fixed -right-32 top-1/3 h-[480px] w-[480px] rounded-full bg-[#00D9FF]/16 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 h-[380px] w-[560px] rounded-full bg-[#A855F7]/14 blur-[130px]" />

      {/* Top Glass Header */}
      <header className="relative z-20 mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D9FF]/40 bg-[#141E35] shadow-[0_0_24px_-4px_rgba(0,217,255,0.45)]">
            <ShieldCheck className="h-5 w-5 text-[#00D9FF]" />
          </span>
          <div className="leading-none">
            <span className="block text-lg font-extrabold tracking-widest text-white">
              CYBER<span className="text-[#00D9FF]">SHIELD</span>
            </span>
            <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.2em] text-[#9CAAC2]">
              Forensics &amp; Privacy
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#9CAAC2] md:flex">
          <a href="#features" className="transition hover:text-[#00D9FF]">
            Features
          </a>
          <a href="#how-it-works" className="transition hover:text-[#00D9FF]">
            How It Works
          </a>
          <a href="#stats" className="transition hover:text-[#00D9FF]">
            Telemetry
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link to={isAuthenticated ? "/dashboard" : "/login"}>
            <Button variant="primary" size="md">
              {isAuthenticated ? "Open Console" : "Get Started"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </header>

      {/* FULL-SCREEN HERO */}
      <section className="relative z-10 mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl items-center gap-12 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#00D9FF]/30 bg-[#141E35]/80 px-4 py-1.5 text-xs font-semibold text-[#00D9FF] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            Digital Forensics &bull; Privacy &bull; Cloud Security
          </div>

          <h1 className="text-4xl font-black leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[4.1rem]">
            Your Data. Your Privacy.{" "}
            <span className="cs-gradient-text block sm:inline">
              Our Priority.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#9CAAC2] sm:text-lg">
            A next-generation cybersecurity command center uniting local data
            leakage forensics, zero-network URL threat inspection, scam incident
            triage, and interactive cyber readiness training.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link to={isAuthenticated ? "/dashboard" : "/login"}>
              <Button variant="primary" size="lg">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg">
                Explore Features
              </Button>
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-6 text-xs text-[#9CAAC2]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#00E5A8] shadow-[0_0_8px_#00E5A8]" />
              bcrypt + JWT RBAC
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#00D9FF] shadow-[0_0_8px_#00D9FF]" />
              Client-Side Data Masking
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#A855F7] shadow-[0_0_8px_#A855F7]" />
              FastAPI + MySQL Ready
            </span>
          </div>
        </motion.div>

        {/* Animated Shield Orbital Visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex items-center justify-center lg:col-span-5"
        >
          <div className="relative flex h-[340px] w-[340px] items-center justify-center sm:h-[400px] sm:w-[400px]">
            {/* Outer rotating orbital ring */}
            <div className="cs-spin-slow absolute inset-0 rounded-full border border-dashed border-[#635BFF]/45">
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#00D9FF] shadow-[0_0_14px_#00D9FF]" />
              <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#A855F7] shadow-[0_0_14px_#A855F7]" />
            </div>

            {/* Inner counter-rotating ring */}
            <div className="cs-spin-reverse absolute inset-8 rounded-full border border-[#00D9FF]/30">
              <span className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-[#00E5A8] shadow-[0_0_12px_#00E5A8]" />
            </div>

            {/* Core Glow */}
            <div className="animate-soft-pulse absolute inset-16 rounded-full bg-gradient-to-tr from-[#635BFF]/30 via-[#A855F7]/25 to-[#00D9FF]/30 blur-2xl" />

            {/* Central Glass Shield Core */}
            <div className="cs-glass relative flex h-44 w-44 flex-col items-center justify-center rounded-3xl border border-[#00D9FF]/40 shadow-[0_0_60px_-10px_rgba(99,91,255,0.65)]">
              <ShieldCheck className="h-20 w-20 text-[#00D9FF] drop-shadow-[0_0_20px_rgba(0,217,255,0.55)]" />
              <span className="mt-2 font-mono text-[11px] font-bold tracking-[0.22em] text-[#00E5A8]">
                PROTECTED
              </span>
            </div>

            {/* Floating Telemetry Chips */}
            <motion.div
              animate={{ y: [-6, 6, -6] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="cs-glass absolute -left-2 top-14 flex items-center gap-2 rounded-xl border border-[#00E5A8]/35 px-3 py-2 text-xs shadow-xl"
            >
              <Fingerprint className="h-4 w-4 text-[#00E5A8]" />
              <div>
                <p className="font-bold text-white">PII Masked</p>
                <p className="text-[10px] text-[#9CAAC2]">Zero raw leakage</p>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [6, -6, 6] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
              className="cs-glass absolute -right-2 bottom-16 flex items-center gap-2 rounded-xl border border-[#A855F7]/40 px-3 py-2 text-xs shadow-xl"
            >
              <Lock className="h-4 w-4 text-[#A855F7]" />
              <div>
                <p className="font-bold text-white">Heuristic Engine</p>
                <p className="text-[10px] text-[#9CAAC2]">Safe offline checks</p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ANIMATED STATISTICS */}
      <section id="stats" className="relative z-10 border-y border-[#9CAAC2]/12 bg-[#111A30]/60 py-14 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="text-center lg:text-left">
                <p className={`text-4xl font-black tracking-tight ${stat.accent}`}>
                  <AnimatedCounter
                    target={stat.value}
                    decimals={stat.decimals || 0}
                    suffix={stat.suffix}
                  />
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#9CAAC2]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-[11px] text-[#6F809E] lg:text-left">
            * Demonstration benchmark metrics displayed for presentation purposes.
          </p>
        </div>
      </section>

      {/* FEATURE SHOWCASE */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
            Security Modules
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Engineered for Modern Forensics &amp; Privacy
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#9CAAC2] sm:text-base">
            Every workflow combines transparent security engineering with a
            clean, responsive command-center interface.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
            >
              <Card hover className="flex h-full flex-col p-6">
                <div className="mb-5 flex items-start justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border ${feat.color}`}
                  >
                    <feat.icon className="h-6 w-6" />
                  </div>
                  <span className="rounded-full border border-[#9CAAC2]/18 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-[#9CAAC2]">
                    {feat.badge}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{feat.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#9CAAC2]">
                  {feat.description}
                </p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative z-10 border-t border-[#9CAAC2]/12 bg-[#111A30]/50 py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              From Threat Signal to Verified Action
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
              >
                <Card className="relative h-full p-7">
                  <span className="font-mono text-4xl font-black text-[#635BFF]/30">
                    {item.step}
                  </span>
                  <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#00D9FF]/30 bg-[#00D9FF]/10 text-[#00D9FF]">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9CAAC2]">
                    {item.description}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link to={isAuthenticated ? "/scanner" : "/signup"}>
              <Button variant="primary" size="lg">
                Launch CYBERSHIELD Now
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-[#9CAAC2]/12 bg-[#060A15] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-xs text-[#9CAAC2] sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00D9FF]" />
            <span className="font-bold tracking-wider text-white">
              CYBERSHIELD
            </span>
            <span>&middot; Digital Forensics, Privacy &amp; Cloud Security</span>
          </div>
          <div className="flex gap-6">
            <a href="#features" className="hover:text-[#00D9FF]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#00D9FF]">
              How It Works
            </a>
            <Link to="/login" className="hover:text-[#00D9FF]">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-[#00D9FF]">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
