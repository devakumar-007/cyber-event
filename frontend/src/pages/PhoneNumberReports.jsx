import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  Info,
  PhoneCall,
  Search,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField, SelectField, TextareaField } from "../components/FormField";
import { SCAM_TYPES } from "../data/mockData";
import {
  extractApiError,
  fetchTopPhoneReports,
  flagPhoneReport,
  lookupPhoneNumber,
  submitPhoneReport,
} from "../services/api";

export default function PhoneNumberReports() {
  const [lookupInput, setLookupInput] = useState("");
  const [lookupRes, setLookupRes] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [form, setForm] = useState({ phone_number: "", category: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [topNumbers, setTopNumbers] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadTop = useCallback(async () => {
    try {
      setTopNumbers(await fetchTopPhoneReports());
    } catch {
      // Soft fail
    }
  }, []);

  useEffect(() => {
    loadTop();
  }, [loadTop]);

  const handleLookup = async (e) => {
    e.preventDefault();
    setErr("");
    setLookupRes(null);
    if (lookupInput.trim().length < 6) {
      setErr("Enter at least 6 digits to check reports.");
      return;
    }
    setLookupLoading(true);
    try {
      setLookupRes(await lookupPhoneNumber(lookupInput.trim()));
    } catch (error) {
      setErr(extractApiError(error, "Unable to search phone number reports."));
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (!form.phone_number.trim() || !form.category || form.description.trim().length < 12) {
      setErr("Provide a valid phone number, category, and description (12+ chars).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitPhoneReport(form);
      setMsg(res.message);
      setForm({ phone_number: "", category: "", description: "" });
      loadTop();
    } catch (error) {
      setErr(extractApiError(error, "Unable to submit phone report."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFB547]">
          Community Lookup
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">Phone Number Scam Reports</h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Check community reports for suspicious numbers or submit an unverified
          report to help warn others. Reporter identities are never exposed.
        </p>
      </div>

      {err && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">
          <AlertCircle className="h-4 w-4 shrink-0" /> {err}
        </div>
      )}
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs text-[#00E5A8]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Lookup */}
        <Card className="p-6">
          <h2 className="text-lg font-bold text-white">Look Up a Number</h2>
          <form onSubmit={handleLookup} className="mt-4 flex gap-2">
            <InputField
              id="ph-lookup"
              icon={Search}
              placeholder="e.g., 9876543210"
              className="flex-1"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
            />
            <Button type="submit" variant="primary" loading={lookupLoading}>Search</Button>
          </form>

          {lookupRes && (
            <div className="mt-5 space-y-3 rounded-xl border border-[#9CAAC2]/16 bg-[#0B1326]/80 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#00D9FF]">{lookupRes.normalized_phone}</span>
                <span className="rounded-full border border-[#FFB547]/40 bg-[#FFB547]/12 px-2.5 py-0.5 text-xs font-bold text-[#FFB547]">
                  {lookupRes.report_count} Unverified {lookupRes.report_count === 1 ? "Report" : "Reports"}
                </span>
              </div>
              <p className="text-xs text-[#9CAAC2]">{lookupRes.disclaimer}</p>
              {lookupRes.recent_reports?.map((r) => (
                <div key={r.id} className="rounded-lg border border-[#9CAAC2]/12 bg-[#080D1B] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{r.category}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await flagPhoneReport(r.id);
                        setMsg("Flagged report for moderator review.");
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-[#9CAAC2] hover:text-[#FF5470] cursor-pointer"
                    >
                      <Flag className="h-3 w-3" /> Flag Abuse
                    </button>
                  </div>
                  <p className="mt-1 text-[#C8D4EA]">{r.summary}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Submit */}
        <Card className="p-6">
          <h2 className="text-lg font-bold text-white">Report a Suspicious Number</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <InputField
              id="ph-num"
              label="Phone Number"
              icon={PhoneCall}
              placeholder="+91 90000 00000"
              value={form.phone_number}
              onChange={(e) => setForm((p) => ({ ...p, phone_number: e.target.value }))}
            />
            <SelectField
              id="ph-cat"
              label="Suspected Category"
              options={SCAM_TYPES}
              placeholder="Select category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            />
            <TextareaField
              id="ph-desc"
              label="Summary (No personal data)"
              rows={3}
              placeholder="Describe the call/SMS claim briefly..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
            <Button type="submit" variant="primary" loading={submitting} className="w-full">
              Submit Unverified Report
            </Button>
          </form>
        </Card>
      </div>

      {/* Aggregated top reported */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Aggregated Recent Reports (Masked)</h2>
          <span className="flex items-center gap-1.5 text-[11px] text-[#9CAAC2]">
            <Info className="h-3.5 w-3.5 text-[#00D9FF]" /> Unverified community data
          </span>
        </div>
        {topNumbers.length === 0 ? (
          <p className="text-sm text-[#9CAAC2]">No phone reports submitted yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topNumbers.map((row) => (
              <div key={row.normalized_phone} className="rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/75 p-4 text-xs">
                <p className="font-mono text-sm font-bold text-white">{row.masked_phone}</p>
                <p className="mt-1 text-[#00D9FF]">{row.top_category}</p>
                <p className="mt-1 text-[#9CAAC2]">{row.report_count} report(s)</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </motion.main>
  );
}
