import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  Info,
  MailWarning,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField, TextareaField } from "../components/FormField";
import { extractApiError, scanEmailContent } from "../services/api";

const RISK_STYLE = {
  high: { label: "High Risk", border: "border-[#FF5470]/45", bg: "bg-[#FF5470]/12", text: "text-[#FF5470]", bar: "bg-[#FF5470]", icon: ShieldAlert },
  medium: { label: "Medium Risk", border: "border-[#FFB547]/45", bg: "bg-[#FFB547]/12", text: "text-[#FFB547]", bar: "bg-[#FFB547]", icon: AlertTriangle },
  low: { label: "Low Risk", border: "border-[#00E5A8]/40", bg: "bg-[#00E5A8]/12", text: "text-[#00E5A8]", bar: "bg-[#00E5A8]", icon: ShieldCheck },
};

const SAMPLE_EMAIL = {
  sender: "security-alert@hdfc-kyc-update99.gmail.com",
  subject: "URGENT: Account will be blocked within 24 hours - Verify KYC",
  body: "Dear Customer, Your HDFC Bank account has been suspended due to pending KYC. Click the link below immediately to verify OTP and avoid legal action: http://bit.ly/demo-kyc-verify",
};

export default function EmailScamDetector() {
  const [sender, setSender] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleScan = async (e) => {
    e.preventDefault();
    setError("");
    if (body.trim().length < 5) {
      setError("Paste the email content to analyze (at least 5 characters).");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      setResult(await scanEmailContent({ sender, subject, body }));
    } catch (err) {
      setError(extractApiError(err, "Unable to analyze email right now."));
    } finally {
      setLoading(false);
    }
  };

  const theme = result ? RISK_STYLE[result.risk_level] || RISK_STYLE.low : null;
  const Icon = theme?.icon;

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
            Phishing Defense
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold text-white">Email Scam Detector</h1>
          <p className="mt-1.5 text-sm text-[#9CAAC2]">
            Paste suspicious email headers and text to inspect urgency tactics,
            impersonation clues, and embedded links safely without opening them.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setSender(SAMPLE_EMAIL.sender);
            setSubject(SAMPLE_EMAIL.subject);
            setBody(SAMPLE_EMAIL.body);
            setError("");
          }}
        >
          <Sparkles className="h-4 w-4" /> Load Synthetic Sample
        </Button>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleScan} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="em-sender"
              label="Sender Address (Optional)"
              placeholder="alerts@example-bank.com"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
            />
            <InputField
              id="em-subject"
              label="Email Subject (Optional)"
              placeholder="Urgent action required..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <TextareaField
            id="em-body"
            label="Email Body"
            rows={7}
            placeholder="Paste the email text here (never include your passwords or OTPs)..."
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (error) setError("");
            }}
          />
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#7D8EAE]">
              Raw email text is never saved to the database.
            </p>
            <Button type="submit" variant="primary" loading={loading}>
              {!loading && <MailWarning className="h-4 w-4" />}
              {loading ? "Analyzing..." : "Analyze Email"}
            </Button>
          </div>
        </form>
      </Card>

      {result && theme && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className={`space-y-5 border p-6 sm:p-8 ${theme.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#9CAAC2]/14 pb-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${theme.border} ${theme.bg} ${theme.text}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <span className={`text-xs font-bold uppercase tracking-widest ${theme.text}`}>
                    Automated Email Assessment
                  </span>
                  <h2 className="text-2xl font-extrabold text-white">{theme.label}</h2>
                </div>
              </div>
              <div className="rounded-xl border border-[#9CAAC2]/15 bg-[#080D1B] px-4 py-2 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#9CAAC2]">Risk Score</p>
                <p className={`text-2xl font-black ${theme.text}`}>{result.risk_score}/100</p>
              </div>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-[#080D1B]">
              <div className={`h-full rounded-full ${theme.bar}`} style={{ width: `${Math.max(result.risk_score, 3)}%` }} />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-white">Detected Indicators</h3>
              {result.indicators.map((ind, i) => (
                <div key={i} className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/80 px-4 py-3 text-sm">
                  <span className="mr-2 rounded-full border border-[#635BFF]/40 bg-[#635BFF]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#A5A0FF]">
                    {ind.category}
                  </span>
                  <span className="text-[#C8D4EA]">{ind.message}</span>
                </div>
              ))}
            </div>

            {result.extracted_urls?.length > 0 && (
              <div className="space-y-2 rounded-xl border border-[#FFB547]/35 bg-[#FFB547]/10 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFB547]">
                  Embedded Links Found (Non-Clickable Plain Text)
                </h3>
                {result.extracted_urls.map((u, i) => (
                  <div key={i} className="rounded-lg bg-[#080D1B]/70 p-3 text-xs">
                    <p className="break-all font-mono text-[#EAF0FF]">{u.url}</p>
                    <p className="mt-1 text-[#9CAAC2]">{u.warnings?.[0]}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-[#00D9FF]/30 bg-[#00D9FF]/10 p-4 text-sm">
              <p className="font-bold text-[#00D9FF]">Recommended Actions</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#C8D4EA]">
                {result.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
              </ul>
            </div>

            <p className="flex items-start gap-2 text-xs text-[#7D8EAE]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" /> {result.disclaimer}
            </p>
          </Card>
        </motion.div>
      )}
    </motion.main>
  );
}
