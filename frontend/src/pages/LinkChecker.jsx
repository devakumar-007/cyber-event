import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Globe,
  HelpCircle,
  Info,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import {
  extractApiError,
  fetchUrlAnalysisHistory,
  submitUrlAnalysis,
} from "../services/api";

const RISK_BAND_STYLE = {
  low: {
    label: "Low Risk",
    border: "border-[#00E5A8]/40",
    bg: "bg-[#00E5A8]/12",
    text: "text-[#00E5A8]",
    badge: "border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]",
  },
  moderate: {
    label: "Moderate Risk",
    border: "border-[#00D9FF]/40",
    bg: "bg-[#00D9FF]/12",
    text: "text-[#00D9FF]",
    badge: "border-[#00D9FF]/40 bg-[#00D9FF]/12 text-[#00D9FF]",
  },
  medium: {
    label: "Medium Risk",
    border: "border-[#FFB547]/45",
    bg: "bg-[#FFB547]/12",
    text: "text-[#FFB547]",
    badge: "border-[#FFB547]/45 bg-[#FFB547]/12 text-[#FFB547]",
  },
  high: {
    label: "High Risk",
    border: "border-[#FF7A45]/50",
    bg: "bg-[#FF7A45]/12",
    text: "text-[#FF8C5C]",
    badge: "border-[#FF7A45]/45 bg-[#FF7A45]/12 text-[#FF8C5C]",
  },
  critical: {
    label: "Critical Risk",
    border: "border-[#FF5470]/55",
    bg: "bg-[#FF5470]/15",
    text: "text-[#FF5470]",
    badge: "border-[#FF5470]/50 bg-[#FF5470]/15 text-[#FF7E94]",
  },
  unavailable: {
    label: "Unavailable",
    border: "border-[#FFB547]/45",
    bg: "bg-[#FFB547]/12",
    text: "text-[#FFD08A]",
    badge: "border-[#FFB547]/45 bg-[#FFB547]/12 text-[#FFD08A]",
  },
};

const STATUS_META = {
  confirmed_threat: { icon: ShieldAlert, color: "text-[#FF5470]" },
  suspicious: { icon: AlertTriangle, color: "text-[#FFB547]" },
  no_known_threat: { icon: ShieldCheck, color: "text-[#00E5A8]" },
  inconclusive: { icon: HelpCircle, color: "text-[#00D9FF]" },
  scan_failed: { icon: ShieldOff, color: "text-[#FFB547]" },
};

const CONFIDENCE_BADGE = {
  high: "border-[#00E5A8]/40 bg-[#00E5A8]/10 text-[#00E5A8]",
  moderate: "border-[#00D9FF]/40 bg-[#00D9FF]/10 text-[#00D9FF]",
  low: "border-[#FFB547]/40 bg-[#FFB547]/10 text-[#FFB547]",
  none: "border-[#9CAAC2]/30 bg-white/5 text-[#9CAAC2]",
};

const SEVERITY_PILL = {
  high: "border-[#FF5470]/45 bg-[#FF5470]/12 text-[#FF7E94]",
  medium: "border-[#FFB547]/45 bg-[#FFB547]/12 text-[#FFB547]",
  low: "border-[#00D9FF]/35 bg-[#00D9FF]/10 text-[#00D9FF]",
};

const METER_SEGMENTS = [
  { label: "0–19", name: "Low", color: "bg-[#00E5A8]/70" },
  { label: "20–39", name: "Moderate", color: "bg-[#00D9FF]/70" },
  { label: "40–59", name: "Medium", color: "bg-[#FFB547]/80" },
  { label: "60–79", name: "High", color: "bg-[#FF7A45]/80" },
  { label: "80–100", name: "Critical", color: "bg-[#FF5470]/85" },
];

function formatScore(score) {
  return score === null || score === undefined ? "N/A" : `${score}/100`;
}

export default function LinkChecker() {
  const { isAuthenticated } = useAuth();
  const [url, setUrl] = useState("");
  const [lastScannedUrl, setLastScannedUrl] = useState("");
  const [error, setError] = useState("");
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [showHeuristics, setShowHeuristics] = useState(false);
  const [history, setHistory] = useState({
    items: [],
    total: 0,
    page: 1,
    total_pages: 1,
  });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const scanSeqRef = useRef(0);
  const historySeqRef = useRef(0);

  const loadHistory = useCallback(
    async (page = 1) => {
      if (!isAuthenticated) return;
      const seq = ++historySeqRef.current;
      setHistoryLoading(true);
      setHistoryError("");
      try {
        const data = await fetchUrlAnalysisHistory({ page, page_size: 5 });
        if (seq === historySeqRef.current) setHistory(data);
      } catch (err) {
        if (seq === historySeqRef.current) {
          setHistoryError(extractApiError(err, "Unable to load analysis history."));
        }
      } finally {
        if (seq === historySeqRef.current) setHistoryLoading(false);
      }
    },
    [isAuthenticated]
  );

  useEffect(() => {
    loadHistory(1);
  }, [loadHistory]);

  const executeScan = async (rawTarget) => {
    const trimmed = rawTarget.trim();
    setError("");
    setApiError("");
    if (!trimmed) {
      setError("Please enter a URL to analyze.");
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        setError("Only http:// and https:// URLs are supported.");
        return;
      }
    } catch {
      setError("Enter a valid URL starting with http:// or https://.");
      return;
    }

    const seq = ++scanSeqRef.current;
    setLastScannedUrl(trimmed);
    setResult(null);
    setShowHeuristics(false);
    setLoading(true);
    try {
      const response = await submitUrlAnalysis({ url: trimmed });
      if (seq !== scanSeqRef.current) return;
      setResult(response);
      // Expand heuristics automatically when intel failed or conflicted
      if (
        response.assessment_status === "scan_failed" ||
        response.assessment_status === "suspicious" ||
        response.assessment_status === "inconclusive"
      ) {
        setShowHeuristics(true);
      }
      loadHistory(1);
    } catch (err) {
      if (seq === scanSeqRef.current) {
        setApiError(extractApiError(err, "Failed to contact the URL scanning service."));
      }
    } finally {
      if (seq === scanSeqRef.current) setLoading(false);
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    if (!loading) executeScan(url);
  };

  const band = result
    ? RISK_BAND_STYLE[result.risk_level] || RISK_BAND_STYLE.unavailable
    : null;
  const statusMeta = result
    ? STATUS_META[result.assessment_status] || STATUS_META.inconclusive
    : null;
  const StatusIcon = statusMeta?.icon || HelpCircle;
  const hasScore =
    result && result.risk_score !== null && result.risk_score !== undefined;

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
          Threat Intelligence + Heuristic Risk Engine
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          Scam Link Checker
        </h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Separates Google Safe Browsing API v5 lookups from conservative URL
          pattern heuristics using application-defined risk bands (0–100).
        </p>
      </div>

      {/* Input Card */}
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleAnalyze} noValidate className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <InputField
              id="url-input"
              label="Website URL"
              type="text"
              icon={Link2}
              placeholder="https://example.com"
              className="flex-1"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError("");
                if (apiError) setApiError("");
              }}
              error={error}
            />
            <div className="sm:pt-[22px]">
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="h-[42px] w-full sm:w-auto"
              >
                {!loading && <Search className="h-4 w-4" />}
                {loading ? "Analyzing..." : "Analyze URL"}
              </Button>
            </div>
          </div>

          {apiError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {apiError}
              </span>
              {lastScannedUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => executeScan(lastScannedUrl)}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </Button>
              )}
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-[#FFB547]/30 bg-[#FFB547]/10 px-4 py-3 text-xs text-[#FFD08A]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB547]" />
            <p>
              Submitted URLs are never visited or displayed as clickable links.{" "}
              <strong>No automated scan guarantees a website is safe.</strong>{" "}
              Never enter passwords, OTPs, or payment details on suspicious sites.
            </p>
          </div>
        </form>
      </Card>

      {/* Loading State */}
      {loading && (
        <Card className="relative overflow-hidden p-10 text-center">
          <div className="cs-scan-line" />
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#00D9FF]" />
          <p className="mt-4 text-sm font-bold text-white">
            Evaluating Threat Intelligence &amp; URL Heuristics...
          </p>
          <p className="mt-1 text-xs text-[#9CAAC2]">
            Querying Google Safe Browsing API v5 without visiting the target URL
          </p>
        </Card>
      )}

      {/* Result Card */}
      {!loading && result && band && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className={`space-y-5 border p-6 sm:p-8 ${band.border}`}>
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-[#9CAAC2]/14 pb-5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${band.border} ${band.bg} ${statusMeta.color}`}
                >
                  <StatusIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-bold uppercase tracking-widest ${statusMeta.color}`}>
                    {result.status_label}
                  </p>
                  <h2 className="text-xl font-extrabold text-white sm:text-2xl">
                    {result.risk_label}
                  </h2>
                  <p className="mt-0.5 break-all font-mono text-xs text-[#9CAAC2]">
                    {result.submitted_url}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <div className="rounded-xl border border-[#9CAAC2]/15 bg-[#080D1B]/85 px-4 py-2.5 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-[#9CAAC2]">
                    Risk Score
                  </p>
                  <p className={`text-2xl font-black ${band.text}`}>
                    {formatScore(result.risk_score)}
                  </p>
                </div>
                {result.assessment_status === "scan_failed" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => executeScan(result.submitted_url)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </Button>
                )}
              </div>
            </div>

            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-3 py-1 font-medium text-[#00D9FF]">
                <Globe className="h-3.5 w-3.5" />
                {result.threat_intel_source}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-semibold capitalize ${
                  CONFIDENCE_BADGE[result.confidence] || CONFIDENCE_BADGE.none
                }`}
              >
                Confidence: {result.confidence}
              </span>
              {result.cache_hit && (
                <span className="rounded-full border border-[#635BFF]/40 bg-[#635BFF]/12 px-2.5 py-1 text-[11px] text-[#A5A0FF]">
                  Cached Lookup ({result.cache_duration || "TTL"})
                </span>
              )}
              {result.deduplicated && (
                <span className="rounded-full border border-[#9CAAC2]/25 bg-white/5 px-2.5 py-1 text-[11px] text-[#9CAAC2]">
                  Recent Duplicate Reused
                </span>
              )}
              <span className="text-[11px] text-[#6E7E9B]">
                Checked: {new Date(result.checked_at || result.analyzed_at).toLocaleString()}
              </span>
            </div>

            {/* 5-Band Visual Risk Meter */}
            {hasScore ? (
              <div className="space-y-2 rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/65 p-4">
                <div className="flex items-center justify-between text-[11px] text-[#9CAAC2]">
                  <span>Application-Defined Risk Bands (0–100)</span>
                  <span className={`font-mono font-bold ${band.text}`}>
                    Score: {result.risk_score}/100 ({result.risk_label})
                  </span>
                </div>
                <div className="relative pt-2">
                  <div className="flex h-3 w-full overflow-hidden rounded-full">
                    {METER_SEGMENTS.map((seg) => (
                      <div key={seg.label} className={`h-full flex-1 ${seg.color}`} />
                    ))}
                  </div>
                  <div
                    className="absolute top-0.5 h-6 w-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_#fff] transition-all duration-500"
                    style={{ left: `${Math.max(1, Math.min(99, result.risk_score))}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[#7D8EAE]">
                  {METER_SEGMENTS.map((seg) => (
                    <span key={seg.label} className="text-center">
                      {seg.name} ({seg.label})
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-[#FFB547]/45 bg-[#FFB547]/10 px-4 py-3 text-xs text-[#FFD08A]">
                <ShieldOff className="h-4 w-4 shrink-0 text-[#FFB547]" />
                <span>
                  Combined risk score is <strong>Unavailable</strong> because external
                  threat intelligence did not complete. Secondary heuristic findings
                  are shown separately below.
                </span>
              </div>
            )}

            {/* Confirmed Threat Categories */}
            {Array.isArray(result.threat_labels) && result.threat_labels.length > 0 && (
              <div className="rounded-xl border border-[#FF5470]/45 bg-[#FF5470]/10 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#FF5470]">
                  Confirmed Threat Matches ({result.direct_match ? "Direct URL" : "Host / Path Prefix"})
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {result.threat_labels.map((label, idx) => (
                    <span
                      key={`${label}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5470]/50 bg-[#FF5470]/20 px-3 py-1 text-xs font-bold text-[#FF99AB]"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Assessment Explanation */}
            <div className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/75 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">Assessment Evidence</h3>
                <span className="text-[11px] text-[#9CAAC2]">{result.confidence_reason}</span>
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {result.reasons.map((reason, idx) => (
                  <li key={`${idx}-${reason}`} className="flex items-start gap-2.5">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${band.text} bg-current`} />
                    <span className="text-[#C8D4EA]">{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Secondary Heuristic Assessment (Separated Clearly) */}
            <div className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/55">
              <button
                type="button"
                onClick={() => setShowHeuristics((prev) => !prev)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-semibold text-[#C8D4EA] transition hover:text-white cursor-pointer"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span>Secondary Heuristic Pattern Score (Not Proof of Safety)</span>
                  <span className="rounded-md border border-[#9CAAC2]/20 bg-[#080D1B] px-2 py-0.5 font-mono text-[11px] text-[#00D9FF]">
                    {result.heuristic_score ?? 0}/100
                  </span>
                </span>
                {showHeuristics ? (
                  <ChevronUp className="h-4 w-4 text-[#9CAAC2]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#9CAAC2]" />
                )}
              </button>
              {showHeuristics && (
                <div className="space-y-2.5 border-t border-[#9CAAC2]/12 px-5 py-4 text-xs">
                  {Array.isArray(result.heuristic_details) && result.heuristic_details.length > 0 ? (
                    result.heuristic_details.map((ind) => (
                      <div
                        key={ind.code}
                        className="rounded-lg border border-[#9CAAC2]/14 bg-[#080D1B]/75 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-white">{ind.title}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="rounded border border-[#9CAAC2]/20 px-1.5 py-0.5 text-[10px] uppercase text-[#9CAAC2]">
                              {ind.group}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                SEVERITY_PILL[ind.severity] || SEVERITY_PILL.low
                              }`}
                            >
                              {ind.severity} (+{ind.weight})
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-[#C8D4EA]">{ind.detail}</p>
                      </div>
                    ))
                  ) : Array.isArray(result.heuristic_indicators) && result.heuristic_indicators.length > 0 ? (
                    result.heuristic_indicators.map((txt, idx) => (
                      <p key={idx} className="text-[#C8D4EA]">• {txt}</p>
                    ))
                  ) : (
                    <p className="text-[#9CAAC2]">
                      No secondary URL pattern warnings triggered (this does not prove the destination is safe).
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#00D9FF]/30 bg-[#00D9FF]/10 p-4 text-sm">
              <p className="font-bold text-[#00D9FF]">Recommended Safety Actions</p>
              <p className="mt-1 text-[#C8D4EA]">{result.recommendation}</p>
            </div>

            <p className="flex items-start gap-2 text-xs text-[#7D8EAE]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              {result.disclaimer}
            </p>
          </Card>
        </motion.div>
      )}

      {/* Recent Analysis History */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#9CAAC2]/12 px-6 py-4">
          <span className="flex items-center gap-2 text-base font-bold text-white">
            <Clock className="h-4 w-4 text-[#00D9FF]" />
            Recent Analysis History
          </span>
          <span className="text-xs text-[#9CAAC2]">{history.total} scans</span>
        </div>

        {historyError && (
          <div className="border-b border-[#FF5470]/30 bg-[#FF5470]/10 px-6 py-3 text-xs text-[#FF7E94]">
            {historyError}
          </div>
        )}

        {historyLoading ? (
          <div className="flex justify-center py-10 text-sm text-[#9CAAC2]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#00D9FF]" /> Loading...
          </div>
        ) : history.items.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#9CAAC2]">
            No URLs analyzed yet.
          </div>
        ) : (
          <div className="divide-y divide-[#9CAAC2]/12">
            {history.items.map((item) => {
              const t = RISK_BAND_STYLE[item.risk_level] || RISK_BAND_STYLE.unavailable;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs text-[#EAF0FF]">
                      {item.submitted_url}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="text-[#6E7E9B]">
                        {new Date(item.analyzed_at).toLocaleString()}
                      </span>
                      <span className="text-[#9CAAC2]">
                        &middot; {item.status_label}
                      </span>
                      {Array.isArray(item.threat_labels) &&
                        item.threat_labels.map((label, idx) => (
                          <span
                            key={`${item.id}-${idx}-${label}`}
                            className="rounded-full border border-[#FF5470]/45 bg-[#FF5470]/12 px-2 py-0.5 text-[10px] font-semibold text-[#FF99AB]"
                          >
                            {label}
                          </span>
                        ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${t.badge}`}
                    >
                      {item.risk_label}
                    </span>
                    <span className="w-14 text-right font-mono text-xs font-bold text-white">
                      {formatScore(item.risk_score)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {history.total_pages > 1 && (
          <div className="flex items-center justify-between border-t border-[#9CAAC2]/12 px-6 py-3 text-xs text-[#9CAAC2]">
            <span>
              Page {history.page} of {history.total_pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={history.page <= 1 || historyLoading}
                onClick={() => loadHistory(history.page - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={history.page >= history.total_pages || historyLoading}
                onClick={() => loadHistory(history.page + 1)}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </motion.main>
  );
}
