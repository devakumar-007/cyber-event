import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Info,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField, TextareaField } from "../components/FormField";
import { extractApiError, scanSmsContent } from "../services/api";

const RISK_STYLE = {
  high: { label: "High Risk", border: "border-[#FF5470]/45", bg: "bg-[#FF5470]/12", text: "text-[#FF5470]", bar: "bg-[#FF5470]", icon: ShieldAlert },
  medium: { label: "Medium Risk", border: "border-[#FFB547]/45", bg: "bg-[#FFB547]/12", text: "text-[#FFB547]", bar: "bg-[#FFB547]", icon: AlertTriangle },
  low: { label: "Low Risk", border: "border-[#00E5A8]/40", bg: "bg-[#00E5A8]/12", text: "text-[#00E5A8]", bar: "bg-[#00E5A8]", icon: ShieldCheck },
};

export default function SmsScamDetector() {
  const [senderId, setSenderId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleScan = async (e) => {
    e.preventDefault();
    setError("");
    if (message.trim().length < 3) {
      setError("Paste the SMS message to analyze.");
      return;
    }
    setLoading(true);
    setResult(null);
    setCopied(false);
    try {
      setResult(await scanSmsContent({ sender_id: senderId, message }));
    } catch (err) {
      setError(extractApiError(err, "Unable to analyze SMS message."));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.report_summary) return;
    try {
      await navigator.clipboard.writeText(result.report_summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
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
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">
            Smishing Protection
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold text-white">SMS Scam Detector</h1>
          <p className="mt-1.5 text-sm text-[#9CAAC2]">
            Check suspicious SMS or WhatsApp texts for fake prizes, payment requests,
            urgency pressure, and shortened phishing links.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setSenderId("VM-DEMO99");
            setMessage("Congratulations! You have won cashback of Rs 5000. Share OTP or enter UPI PIN via http://tinyurl.com/demo-prize immediately before it expires today!");
            setError("");
          }}
        >
          <Sparkles className="h-4 w-4" /> Load Demo SMS
        </Button>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleScan} className="space-y-4">
          <InputField
            id="sms-sender"
            label="Sender ID / Phone Number (Optional)"
            placeholder="e.g., AX-BANK or +91 90000 00000"
            value={senderId}
            onChange={(e) => setSenderId(e.target.value)}
          />
          <TextareaField
            id="sms-msg"
            label="SMS / Message Text"
            rows={5}
            placeholder="Paste the suspicious SMS message here (never paste real OTPs)..."
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error) setError("");
            }}
          />
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#7D8EAE]">Raw SMS text is never stored.</p>
            <Button type="submit" variant="primary" loading={loading}>
              {!loading && <MessageSquareWarning className="h-4 w-4" />}
              {loading ? "Analyzing..." : "Analyze SMS"}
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
                  <span className={`text-xs font-bold uppercase tracking-widest ${theme.text}`}>SMS Risk Assessment</span>
                  <h2 className="text-2xl font-extrabold text-white">{theme.label}</h2>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-[#9CAAC2]/15 bg-[#080D1B] px-4 py-2 text-center">
                  <p className="text-[10px] uppercase text-[#9CAAC2]">Score</p>
                  <p className={`text-2xl font-black ${theme.text}`}>{result.risk_score}/100</p>
                </div>
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4 text-[#00E5A8]" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy Report"}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              {result.indicators.map((ind, i) => (
                <div key={i} className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/80 px-4 py-3 text-sm">
                  <span className="mr-2 rounded-full border border-[#A855F7]/40 bg-[#A855F7]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#D8B4FE]">
                    {ind.category}
                  </span>
                  <span className="text-[#C8D4EA]">{ind.message}</span>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#00D9FF]/30 bg-[#00D9FF]/10 p-4">
              <p className="text-sm font-bold text-[#00D9FF]">Safety Recommendations</p>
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
