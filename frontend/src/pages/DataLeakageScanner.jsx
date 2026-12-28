import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSearch2,
  FileText,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";

import { extractApiError, scanLeakageText } from "../services/api";

const ACCEPTED_EXTS = [".txt", ".csv", ".json", ".log", ".env", ".md", ".xml", ".sql"];

const DEMO_SAMPLE_CONTENT = `# Synthetic Demo Config Log (Safe Sample Data)
app_env=staging
support_email=analyst.demo@example.com
backup_contact=9876543210
api_key=sk_demo_9918273645abcdef12345678
internal_ip=192.0.2.42
sample_card=4111-1111-1111-1234
sample_pan=ABCDE1234F
note=All values in this demo file are synthetic placeholders.
`;

function maskValue(val, type) {
  const s = String(val);
  if (type === "Email Address") {
    const [u, d] = s.split("@");
    return `${u.slice(0, 2)}${"•".repeat(Math.max(u.length - 2, 3))}@${d}`;
  }
  if (s.length <= 6) return "••••••";
  return `${s.slice(0, 3)}${"•".repeat(Math.min(Math.max(s.length - 6, 4), 10))}${s.slice(-3)}`;
}

const DETECTION_RULES = [
  {
    category: "API Key / Secret Token",
    severity: "Critical",
    weight: 30,
    regex: /\b(?:sk|pk|api|tok|key)[_-][a-zA-Z0-9_-]{12,}\b/g,
  },
  {
    category: "JWT Access Token",
    severity: "Critical",
    weight: 30,
    regex: /\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\b/g,
  },
  {
    category: "Card-like Number",
    severity: "High",
    weight: 25,
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
  },
  {
    category: "PAN-like Identifier",
    severity: "High",
    weight: 22,
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  },
  {
    category: "Email Address",
    severity: "Medium",
    weight: 10,
    regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  },
  {
    category: "Phone Number",
    severity: "Medium",
    weight: 12,
    regex: /(?:\+?\d{1,3}[-\s]?)?\b\d{10}\b/g,
  },
  {
    category: "IPv4 Address",
    severity: "Low",
    weight: 6,
    regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  },
];

function runLocalScan(text) {
  const findings = [];
  let rawScore = 0;

  for (const rule of DETECTION_RULES) {
    const matches = [...new Set(text.match(rule.regex) || [])];
    if (matches.length > 0) {
      rawScore += rule.weight + Math.min((matches.length - 1) * 5, 15);
      findings.push({
        category: rule.category,
        severity: rule.severity,
        count: matches.length,
        maskedSamples: matches.slice(0, 5).map((m) => maskValue(m, rule.category)),
      });
    }
  }

  const score = Math.min(rawScore, 100);
  const risk =
    score >= 60
      ? { label: "High Risk", color: "text-[#FF5470]", bg: "bg-[#FF5470]/12 border-[#FF5470]/40", bar: "bg-[#FF5470]" }
      : score >= 25
        ? { label: "Medium Risk", color: "text-[#FFB547]", bg: "bg-[#FFB547]/12 border-[#FFB547]/40", bar: "bg-[#FFB547]" }
        : { label: "Low Risk", color: "text-[#00E5A8]", bg: "bg-[#00E5A8]/12 border-[#00E5A8]/40", bar: "bg-[#00E5A8]" };

  return { score, risk, findings, totalMatches: findings.reduce((acc, f) => acc + f.count, 0) };
}

const SEVERITY_STYLE = {
  Critical: "border-[#FF5470]/45 bg-[#FF5470]/14 text-[#FF7E94]",
  High: "border-[#FFB547]/45 bg-[#FFB547]/14 text-[#FFB547]",
  Medium: "border-[#00D9FF]/40 bg-[#00D9FF]/12 text-[#00D9FF]",
  Low: "border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]",
};

export default function DataLeakageScanner() {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileInfo, setFileInfo] = useState(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState(null);
  const [pastedText, setPastedText] = useState("");

  const handlePasteScan = async () => {
    if (!pastedText.trim()) {
      setError("Paste text to inspect for exposed personal data or secrets.");
      return;
    }
    setError("");
    setScanning(true);
    setProgress(55);
    setReport(null);
    try {
      const apiRes = await scanLeakageText(pastedText);
      setProgress(100);
      const risk =
        apiRes.risk_level === "high"
          ? { label: "High Risk", color: "text-[#FF5470]", bg: "bg-[#FF5470]/12 border-[#FF5470]/40", bar: "bg-[#FF5470]" }
          : apiRes.risk_level === "medium"
            ? { label: "Medium Risk", color: "text-[#FFB547]", bg: "bg-[#FFB547]/12 border-[#FFB547]/40", bar: "bg-[#FFB547]" }
            : { label: "Low Risk", color: "text-[#00E5A8]", bg: "bg-[#00E5A8]/12 border-[#00E5A8]/40", bar: "bg-[#00E5A8]" };
      setReport({
        fileName: "pasted-text (not stored)",
        fileSize: pastedText.length,
        scannedAt: new Date().toISOString(),
        mode: apiRes.privacy_notice,
        score: apiRes.risk_score,
        risk,
        totalMatches: apiRes.total_matches,
        findings: (apiRes.findings || []).map((f) => ({
          category: f.category,
          severity: f.severity.charAt(0).toUpperCase() + f.severity.slice(1),
          count: f.count,
          maskedSamples: f.masked_samples,
        })),
      });
    } catch (err) {
      setError(extractApiError(err, "Unable to run leakage text check."));
    } finally {
      setScanning(false);
    }
  };

  const startScan = (name, size, text) => {
    setError("");
    setReport(null);
    setFileInfo({ name, size });
    setScanning(true);
    setProgress(8);

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) {
          clearInterval(timer);
          return 94;
        }
        return prev + Math.floor(Math.random() * 18 + 8);
      });
    }, 180);

    setTimeout(() => {
      clearInterval(timer);
      setProgress(100);
      const result = runLocalScan(text);
      setReport({
        fileName: name,
        fileSize: size,
        scannedAt: new Date().toISOString(),
        mode: "Client-side local pattern inspection (demo — file never leaves your browser)",
        ...result,
      });
      setScanning(false);
    }, 1500);
  };

  const handleFile = (file) => {
    if (!file) return;
    const ext = file.name.includes(".")
      ? `.${file.name.split(".").pop().toLowerCase()}`
      : "";
    if (!ACCEPTED_EXTS.includes(ext)) {
      setError(`Unsupported format. Upload one of: ${ACCEPTED_EXTS.join(", ")}`);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("File exceeds 2 MB limit for browser-side scanning.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => startScan(file.name, file.size, String(reader.result || ""));
    reader.onerror = () => setError("Unable to read the selected file.");
    reader.readAsText(file);
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const exportPayload = {
      platform: "CYBERSHIELD — Data Leakage Scanner",
      fileName: report.fileName,
      scannedAt: report.scannedAt,
      mode: report.mode,
      riskLevel: report.risk.label,
      riskScore: report.score,
      totalMatches: report.totalMatches,
      findings: report.findings,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cybershield-scan-${report.fileName.replace(/[^a-z0-9]/gi, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetScanner = () => {
    setFileInfo(null);
    setReport(null);
    setError("");
    setProgress(0);
    setScanning(false);
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
            Digital Forensics Tool
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
            Data Leakage Scanner
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#9CAAC2]">
            Detect exposed emails, API keys, JWT tokens, card-like numbers, and
            identifiers right in your browser with automatic masking.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            startScan("synthetic-demo.env", DEMO_SAMPLE_CONTENT.length, DEMO_SAMPLE_CONTENT)
          }
        >
          <Sparkles className="h-4 w-4" />
          Try Demo Sample File
        </Button>
      </div>

      {/* Drop Zone */}
      <Card
        className={`relative overflow-hidden border-2 border-dashed p-8 text-center transition sm:p-12 ${
          dragActive
            ? "border-[#00D9FF] bg-[#00D9FF]/8 shadow-[0_0_32px_-8px_rgba(0,217,255,0.45)]"
            : "border-[#9CAAC2]/25 hover:border-[#635BFF]/60"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        {scanning && <div className="cs-scan-line" />}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTS.join(",")}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#635BFF]/40 bg-gradient-to-br from-[#635BFF]/20 to-[#00D9FF]/15 text-[#00D9FF] shadow-[0_0_24px_-6px_rgba(99,91,255,0.5)]">
          {scanning ? (
            <FileSearch2 className="h-8 w-8 animate-pulse" />
          ) : (
            <UploadCloud className="h-8 w-8" />
          )}
        </div>

        <h2 className="mt-5 text-lg font-bold text-white">
          {scanning
            ? `Scanning ${fileInfo?.name}...`
            : "Drag & drop a file to scan locally"}
        </h2>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Files are inspected entirely in your browser and never uploaded to any
          external server.
        </p>

        {scanning ? (
          <div className="mx-auto mt-6 max-w-md">
            <div className="mb-2 flex justify-between font-mono text-xs text-[#00D9FF]">
              <span>PATTERN INSPECTION</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#080D1B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#635BFF] via-[#A855F7] to-[#00D9FF] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {ACCEPTED_EXTS.map((ext) => (
                <span
                  key={ext}
                  className="rounded-md border border-[#9CAAC2]/18 bg-[#0B1326] px-2 py-0.5 font-mono text-[11px] text-[#9CAAC2]"
                >
                  {ext}
                </span>
              ))}
            </div>
            <div className="mt-6">
              <Button variant="primary" onClick={() => inputRef.current?.click()}>
                Browse Files
              </Button>
            </div>
          </>
        )}
      </Card>

      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-sm text-[#FF7E94]">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Paste Text Inspection Mode */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-white">Or Paste Text to Inspect (Masked &amp; Never Stored)</h2>
        <p className="mt-1 text-xs text-[#9CAAC2]">
          Checks emails, phone numbers, Aadhaar/PAN-like IDs, card numbers, JWTs, and API keys using local pattern detection — different from verified external breach databases.
        </p>
        <textarea
          rows={4}
          value={pastedText}
          onChange={(e) => setPastedText(e.target.value)}
          placeholder="Paste text to inspect here (e.g., logs or config snippets)..."
          className="mt-3 w-full rounded-xl border border-[#9CAAC2]/18 bg-[#0B1326] p-3 text-sm text-white placeholder-[#6E7E9B] focus:border-[#00D9FF]/60 focus:outline-none"
        />
        <div className="mt-3 flex flex-wrap justify-between gap-2">
          <Button variant="outline" size="sm" onClick={() => setPastedText("")}>
            Clear Text
          </Button>
          <Button variant="secondary" size="sm" loading={scanning} onClick={handlePasteScan}>
            Inspect Pasted Text
          </Button>
        </div>
      </Card>

      {/* Results */}
      {!scanning && report && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <Card className={`border p-6 sm:p-8 ${report.risk.bg}`}>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#080D1B]/60">
                  {report.score >= 25 ? (
                    <ShieldAlert className={`h-6 w-6 ${report.risk.color}`} />
                  ) : (
                    <ShieldCheck className={`h-6 w-6 ${report.risk.color}`} />
                  )}
                </div>
                <div>
                  <span className={`text-xs font-bold uppercase tracking-widest ${report.risk.color}`}>
                    {report.risk.label}
                  </span>
                  <h3 className="text-2xl font-extrabold text-white">
                    {report.totalMatches} Sensitive{" "}
                    {report.totalMatches === 1 ? "Match" : "Matches"} Found
                  </h3>
                  <p className="mt-0.5 flex items-center gap-2 font-mono text-xs text-[#9CAAC2]">
                    <FileText className="h-3.5 w-3.5" />
                    {report.fileName} ({report.fileSize} bytes)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-white/10 bg-[#080D1B]/70 px-4 py-2 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-[#9CAAC2]">
                    Risk Score
                  </p>
                  <p className={`text-2xl font-black ${report.risk.color}`}>
                    {report.score}/100
                  </p>
                </div>
                <Button variant="accent" onClick={handleDownloadReport}>
                  <Download className="h-4 w-4" />
                  Export JSON
                </Button>
                <Button variant="outline" size="sm" onClick={resetScanner}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>
            </div>

            <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-[#080D1B]/70">
              <div
                className={`h-full rounded-full transition-all duration-500 ${report.risk.bar}`}
                style={{ width: `${Math.max(report.score, 2)}%` }}
              />
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold text-white">
              Detected Sensitive Data Categories (Masked)
            </h3>
            {report.findings.length === 0 ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#00E5A8]/30 bg-[#00E5A8]/10 p-4 text-sm text-[#00E5A8]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                No configured sensitive regex patterns were detected in this file.
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {report.findings.map((f) => (
                  <div
                    key={f.category}
                    className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/80 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">
                        {f.category}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          SEVERITY_STYLE[f.severity] || SEVERITY_STYLE.Medium
                        }`}
                      >
                        {f.severity} ({f.count})
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {f.maskedSamples.map((sample) => (
                        <code
                          key={sample}
                          className="rounded-md border border-[#9CAAC2]/15 bg-[#141E35] px-2 py-1 text-[11px] text-[#00D9FF]"
                        >
                          {sample}
                        </code>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#635BFF]/25 bg-[#635BFF]/8 px-4 py-3 text-xs text-[#9CAAC2]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00D9FF]" />
              <span>
                <strong>Transparency Note:</strong> {report.mode}. Pattern
                checks are heuristic and should not be treated as certified DLP
                auditing.
              </span>
            </div>
          </Card>
        </motion.div>
      )}
    </motion.main>
  );
}
