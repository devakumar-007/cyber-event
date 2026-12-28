import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  FileWarning,
  KeyRound,
  LayoutDashboard,
  Link2,
  MailWarning,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Hero from "../components/Hero";
import FeatureCard from "../components/FeatureCard";
import Card from "../components/Card";
import StatusPanel from "../components/StatusPanel";
import { HOME_STATS } from "../data/mockData";

const PLATFORM_FEATURES = [
  {
    to: "/awareness",
    icon: BookOpenCheck,
    title: "Cyber Awareness Hub",
    badge: "Learn",
    description:
      "Clear guides covering phishing emails, UPI traps, OTP fraud, fake jobs, social media impersonation, and shopping scams.",
  },
  {
    to: "/link-checker",
    icon: Link2,
    title: "Scam Link Checker",
    badge: "Inspect",
    description:
      "Run safe heuristic checks on suspicious URLs without visiting them and review detailed risk indicators.",
  },
  {
    to: "/report-scam",
    icon: FileWarning,
    title: "Report Scam",
    badge: "Report",
    description:
      "Document fraudulent websites, phone numbers, and incident details securely inside your account.",
  },
  {
    to: "/quiz",
    icon: BrainCircuit,
    title: "Cyber Safety Quiz",
    badge: "Practice",
    description:
      "Test your instincts with real-world scam scenarios, server-verified scores, and clear explanations.",
  },
  {
    to: "/dashboard",
    icon: LayoutDashboard,
    title: "User Dashboard",
    badge: "Track",
    description:
      "Monitor your submitted scam reports, URL scan counts, and saved quiz attempt history in one place.",
  },
  {
    to: "/admin",
    icon: ShieldCheck,
    title: "Admin Console",
    badge: "Manage",
    description:
      "Live MySQL analytics, user role management, report triage, awareness CMS, and quiz question CRUD.",
  },
];

const SAFETY_TIPS = [
  {
    icon: MailWarning,
    title: "Pause Before Clicking Urgent Links",
    badge: "Tip 01",
    description:
      "Scammers manufacture panic about blocked bank accounts or expiring KYC. Always verify directly through official apps.",
  },
  {
    icon: KeyRound,
    title: "Guard Your OTPs & UPI PIN",
    badge: "Tip 02",
    description:
      "Never share an OTP over calls or chat. Entering a UPI PIN only approves outgoing payments—never incoming refunds.",
  },
  {
    icon: Smartphone,
    title: "Turn On Multi-Factor Auth",
    badge: "Tip 03",
    description:
      "Protect email, banking, and social accounts with MFA so leaked passwords alone cannot grant unauthorized access.",
  },
];

export default function Home({ apiState, onRefreshHealth }) {
  return (
    <main>
      <Hero apiState={apiState} />

      {/* Stats Strip */}
      <section className="border-b border-[#e5e2db] bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOME_STATS.map((stat) => (
              <div
                key={stat.label}
                className="border-l-2 border-amber-400 pl-4"
              >
                <p className="text-3xl font-extrabold tracking-tight text-[#141413]">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#3d3b36]">
                  {stat.label}
                </p>
                <p className="text-xs text-[#8c8880]">{stat.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#1d4ed8]">
            Platform Modules
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
            Everything You Need to Stay Cyber-Safe
          </h2>
          <p className="mt-2 text-sm text-[#66635c]">
            Navigate any tool from the sidebar or jump straight into a module
            below.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feature) => (
            <FeatureCard
              key={feature.to}
              icon={feature.icon}
              title={feature.title}
              badge={feature.badge}
              description={feature.description}
              footer={
                <Link
                  to={feature.to}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] transition hover:text-[#141413]"
                >
                  Open Module
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              }
            />
          ))}
        </div>
      </section>

      {/* Everyday Safety Tips */}
      <section className="border-y border-[#e5e2db] bg-[#faf9f6] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
                Daily Defense Habits
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
                Latest Cyber Safety Tips
              </h2>
            </div>
            <Link
              to="/awareness"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:underline"
            >
              Browse All Guides
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {SAFETY_TIPS.map((tip) => (
              <Card key={tip.title} className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                    <tip.icon className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8c8880]">
                    {tip.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#141413]">
                  {tip.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#66635c]">
                  {tip.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <StatusPanel apiState={apiState} onRefresh={onRefreshHealth} />
    </main>
  );
}
