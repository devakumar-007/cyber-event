import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, ExternalLink, Search, ShieldAlert } from "lucide-react";
import Card from "../components/Card";
import { InputField } from "../components/FormField";
import { SkeletonCard } from "../components/Skeleton";
import { fetchScamAlerts } from "../services/api";

const CATEGORIES = [
  "All",
  "Phishing",
  "UPI/Payment Fraud",
  "Fake Job Offers",
  "Impersonation",
  "Social Media Scams",
  "Malicious Links",
];

const SEVERITY_BADGE = {
  critical: "border-[#FF5470]/50 bg-[#FF5470]/15 text-[#FF7E94]",
  high: "border-[#FFB547]/45 bg-[#FFB547]/15 text-[#FFB547]",
  medium: "border-[#00D9FF]/40 bg-[#00D9FF]/12 text-[#00D9FF]",
  low: "border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]",
};

export default function ScamAlertCenter() {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (category !== "All") params.category = category;
      if (search.trim()) params.search = search.trim();
      setAlerts(await fetchScamAlerts(params));
    } catch {
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5470]">
          Official Advisories
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">Scam Alert Center</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#9CAAC2]">
          Curated, clearly sourced warnings based on public guidance from NPCI, RBI,
          CERT-In, and the National Cyber Crime Reporting Portal.
        </p>
      </div>

      <Card className="space-y-4 p-5">
        <div className="max-w-md">
          <InputField
            id="alert-search"
            icon={Search}
            placeholder="Search alerts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? "border-[#00D9FF] bg-[#00D9FF]/18 text-white"
                  : "border-[#9CAAC2]/18 bg-white/5 text-[#9CAAC2] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <SkeletonCard /><SkeletonCard />
        </div>
      ) : alerts.length === 0 ? (
        <Card className="py-14 text-center text-sm text-[#9CAAC2]">
          No alerts match your filters.
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {alerts.map((alert) => (
            <Card key={alert.id} className="flex flex-col space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${SEVERITY_BADGE[alert.severity] || SEVERITY_BADGE.medium}`}>
                  {alert.severity}
                </span>
                <span className="text-[11px] text-[#6E7E9B]">Published: {alert.published_at}</span>
              </div>
              <div>
                <h2 className="flex items-start gap-2 text-lg font-bold text-white">
                  <ShieldAlert className="mt-1 h-4 w-4 shrink-0 text-[#FF5470]" />
                  {alert.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#A5A0FF]">{alert.category}</p>
              </div>
              <p className="text-sm leading-relaxed text-[#C8D4EA]">{alert.summary}</p>
              <div className="rounded-xl border border-[#00E5A8]/25 bg-[#00E5A8]/8 p-3.5 text-xs text-[#C8D4EA]">
                <p className="mb-1 flex items-center gap-1.5 font-bold text-[#00E5A8]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Recommended Precautions
                </p>
                {alert.precautions}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-[#9CAAC2]/12 pt-3 text-[11px] text-[#9CAAC2]">
                <span>Source: <strong className="text-white">{alert.source_name}</strong></span>
                {alert.source_url && (
                  <a
                    href={alert.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#00D9FF] hover:underline"
                  >
                    Official Site <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </motion.main>
  );
}
