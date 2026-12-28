import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, Send, ShieldAlert, Sparkles, User } from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { extractApiError, sendAssistantMessage } from "../services/api";

const QUICK_PROMPTS = [
  "How do I spot a fake UPI refund QR code?",
  "What should I do if I clicked a phishing link?",
  "How do I report online fraud in India?",
  "How do fake Telegram job scams work?",
];

export default function AiSafetyAssistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm CyberShield AI Safety Assistant. Ask me anything about phishing, UPI/payment fraud, fake jobs, account security, privacy, or official reporting steps.\n\n*Never share passwords, OTPs, PINs, or card numbers.*",
      provider: "Ready",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const ask = async (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    try {
      const res = await sendAssistantMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.reply, provider: res.provider, mode: res.mode },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: extractApiError(err, "Unable to reach the assistant right now."),
          provider: "Error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">
          Interactive Guidance
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">AI Cyber Safety Assistant</h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Uses Gemini/OpenAI only when credentials are configured on the backend;
          otherwise runs a beginner-friendly rule-based fallback.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => ask(q)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#635BFF]/35 bg-[#635BFF]/12 px-3 py-1.5 text-xs font-medium text-[#D0CDFF] transition hover:border-[#00D9FF]/50 hover:text-white cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-[#00D9FF]" /> {q}
          </button>
        ))}
      </div>

      <Card className="flex h-[500px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#00D9FF]/35 bg-[#00D9FF]/12 text-[#00D9FF]">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-gradient-to-r from-[#635BFF] to-[#7B5BFF] text-white"
                    : "border border-[#9CAAC2]/14 bg-[#0B1326] text-[#EAF0FF]"
                }`}
              >
                {m.text}
                {m.provider && (
                  <p className="mt-2 border-t border-[#9CAAC2]/12 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6E7E9B]">
                    Source: {m.provider}
                  </p>
                )}
              </div>
              {m.role === "user" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/25 text-[#D0CDFF]">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#9CAAC2]">
              <Bot className="h-4 w-4 animate-pulse text-[#00D9FF]" /> Thinking...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex gap-2 border-t border-[#9CAAC2]/14 bg-[#0B1326]/90 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a suspicious message, UPI fraud, or reporting..."
            className="flex-1 rounded-xl border border-[#9CAAC2]/18 bg-[#141E35] px-4 py-2.5 text-sm text-white placeholder-[#6E7E9B] focus:border-[#00D9FF]/60 focus:outline-none"
          />
          <Button type="submit" variant="primary" disabled={!input.trim() || loading}>
            <Send className="h-4 w-4" /> Send
          </Button>
        </form>
      </Card>

      <p className="flex items-center gap-2 text-xs text-[#9CAAC2]">
        <ShieldAlert className="h-4 w-4 shrink-0 text-[#FFB547]" />
        Never paste passwords, OTPs, PINs, CVVs, or card numbers into chat.
      </p>
    </motion.main>
  );
}
