import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { jsPDF } from "jspdf";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileWarning,
  Info,
  Loader2,
  Paperclip,
  PhoneCall,
  ShieldAlert,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import Modal from "../components/Modal";
import { InputField, SelectField, TextareaField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import { SCAM_TYPES } from "../data/mockData";
import {
  extractApiError,
  fetchMyReports,
  submitScamReport,
  uploadReportEvidence,
} from "../services/api";

const INITIAL_FORM = {
  scamType: "",
  platform: "",
  websiteUrl: "",
  phoneNumber: "",
  date: "",
  description: "",
};

const PLATFORMS = ["Email", "SMS", "WhatsApp", "Telegram", "UPI / Payment App", "Website", "Phone Call", "Social Media", "Other"];

const REPORTING_GUIDANCE = {
  India: {
    portal: "National Cyber Crime Reporting Portal — https://cybercrime.gov.in",
    helpline: "Dial 1930 (24×7 National Cyber Crime Helpline)",
    tip: "Report financial fraud immediately to your bank/payment provider to freeze the transaction within the golden hour.",
  },
  "United States": {
    portal: "FBI IC3 — https://www.ic3.gov  |  FTC ReportFraud — https://reportfraud.ftc.gov",
    helpline: "Contact your bank/card issuer immediately",
    tip: "Preserve all headers, screenshots, and transaction references before filing.",
  },
  "United Kingdom": {
    portal: "Action Fraud — https://www.actionfraud.police.uk",
    helpline: "Call 0300 123 2040",
    tip: "Notify your bank promptly if money or card details were compromised.",
  },
  Other: {
    portal: "Contact your national cybercrime authority or local police cyber cell.",
    helpline: "Contact your bank or payment provider immediately for financial loss.",
    tip: "Never share OTPs or remote-access permissions while filing reports.",
  },
};

const STATUS_BADGE = {
  pending: { label: "Pending", style: "border-[#FFB547]/40 bg-[#FFB547]/12 text-[#FFB547]" },
  reviewed: { label: "Reviewed", style: "border-[#00D9FF]/40 bg-[#00D9FF]/12 text-[#00D9FF]" },
  resolved: { label: "Resolved", style: "border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]" },
};

function downloadComplaintPdf(report, country) {
  const doc = new jsPDF();
  const guide = REPORTING_GUIDANCE[country] || REPORTING_GUIDANCE.Other;
  doc.setFontSize(18);
  doc.text("CyberShield — Scam Complaint Summary", 14, 20);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
  doc.line(14, 32, 196, 32);

  doc.setFontSize(12);
  let y = 42;
  const addLine = (label, value) => {
    doc.setFont(undefined, "bold");
    doc.text(`${label}:`, 14, y);
    doc.setFont(undefined, "normal");
    const wrapped = doc.splitTextToSize(String(value || "N/A"), 140);
    doc.text(wrapped, 56, y);
    y += Math.max(wrapped.length * 6, 8);
  };

  addLine("Report ID", `#${report.id}`);
  addLine("Category", report.scam_type);
  addLine("Incident Date", report.incident_date);
  addLine("Status", report.status);
  addLine("Website URL", report.website_url || "Not provided");
  addLine("Phone Number", report.phone_number || "Not provided");
  addLine("Description", report.description);

  y += 6;
  doc.line(14, y, 196, y);
  y += 10;
  doc.setFont(undefined, "bold");
  doc.text(`Official Reporting Guidance (${country})`, 14, y);
  y += 7;
  doc.setFont(undefined, "normal");
  doc.setFontSize(10);
  doc.text(doc.splitTextToSize(guide.portal, 180), 14, y);
  y += 8;
  doc.text(doc.splitTextToSize(guide.helpline, 180), 14, y);
  y += 8;
  doc.text(doc.splitTextToSize(guide.tip, 180), 14, y);
  y += 10;
  doc.setTextColor(120);
  doc.text(
    "Note: This PDF is a personal summary only. It is NOT automatically submitted to any government portal.",
    14,
    y
  );

  doc.save(`cybershield-complaint-${report.id}.pdf`);
}

export default function ReportScam() {
  const { isAuthenticated } = useAuth();
  const [country, setCountry] = useState("India");
  const [form, setForm] = useState(INITIAL_FORM);
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [myReports, setMyReports] = useState({ items: [], total: 0, page: 1, total_pages: 1 });
  const [reportsLoading, setReportsLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);

  const loadMyReports = useCallback(async (page = 1) => {
    if (!isAuthenticated) return;
    setReportsLoading(true);
    try {
      setMyReports(await fetchMyReports({ page, page_size: 5 }));
    } catch {
      // Soft fail
    } finally {
      setReportsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadMyReports(1);
  }, [loadMyReports]);

  const validate = () => {
    const next = {};
    if (!form.scamType) next.scamType = "Please select a scam category.";
    const u = form.websiteUrl.trim();
    const p = form.phoneNumber.trim();
    if (!u && !p) next.contact = "Provide at least one website URL or phone number.";
    if (u) {
      try {
        const parsed = new URL(u);
        if (!["http:", "https:"].includes(parsed.protocol)) next.websiteUrl = "URL must start with http:// or https://.";
      } catch {
        next.websiteUrl = "Enter a valid URL (e.g., https://example.com).";
      }
    }
    if (p && p.length < 5) next.phoneNumber = "Enter a valid phone number.";
    if (!form.date) next.date = "Select the incident date.";
    if (form.description.trim().length < 20) next.description = "Provide at least 20 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setApiError("");
    setSuccessMsg("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const descWithPlatform = form.platform
        ? `[Platform: ${form.platform}] ${form.description.trim()}`
        : form.description.trim();
      const created = await submitScamReport({
        scam_type: form.scamType,
        website_url: form.websiteUrl.trim() || null,
        phone_number: form.phoneNumber.trim() || null,
        description: descWithPlatform,
        incident_date: form.date,
      });

      let extraNote = "";
      if (evidenceFile) {
        try {
          await uploadReportEvidence(created.id, evidenceFile);
          extraNote = " Evidence file securely attached.";
        } catch (uploadErr) {
          extraNote = ` (Report saved, but evidence upload failed: ${extractApiError(uploadErr, "invalid file")})`;
        }
      }

      setForm(INITIAL_FORM);
      setEvidenceFile(null);
      setErrors({});
      setSuccessMsg(`Report #${created.id} logged with status "Pending".${extraNote}`);
      loadMyReports(1);
    } catch (err) {
      setApiError(extractApiError(err, "Unable to submit scam report."));
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "", contact: "" }));
  };

  const guide = REPORTING_GUIDANCE[country] || REPORTING_GUIDANCE.Other;

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFB547]">
          Incident Response &amp; Complaint Assistance
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          Report a Scam
        </h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Submit structured details, attach optional evidence securely, and export a
          downloadable PDF complaint summary.
        </p>
      </div>

      {/* Official Country Guidance */}
      <Card className="border-[#00D9FF]/30 bg-[#00D9FF]/6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-bold text-[#00D9FF]">
            <PhoneCall className="h-4 w-4" /> Official Reporting Instructions
          </p>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-lg border border-[#00D9FF]/30 bg-[#080D1B] px-3 py-1.5 text-xs text-white"
          >
            {Object.keys(REPORTING_GUIDANCE).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="mt-3 space-y-1 text-xs text-[#C8D4EA]">
          <p><strong className="text-white">Portal:</strong> {guide.portal}</p>
          <p><strong className="text-white">Helpline:</strong> {guide.helpline}</p>
          <p className="text-[#FFD08A]">{guide.tip}</p>
        </div>
      </Card>

      <Card className="p-6 sm:p-8">
        {apiError && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">
            <AlertCircle className="h-4 w-4 shrink-0" /> <span>{apiError}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs text-[#00E5A8]">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <SelectField id="scam-type" label="Scam Type" options={SCAM_TYPES} placeholder="Choose category" value={form.scamType} onChange={(e) => updateField("scamType", e.target.value)} error={errors.scamType} />
            <SelectField id="scam-platform" label="Platform" options={PLATFORMS} placeholder="Select platform" value={form.platform} onChange={(e) => updateField("platform", e.target.value)} />
            <InputField id="scam-date" label="Incident Date" type="date" value={form.date} onChange={(e) => updateField("date", e.target.value)} error={errors.date} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <InputField id="scam-url" label="Website URL (Optional)" placeholder="https://suspicious-site.example" value={form.websiteUrl} onChange={(e) => updateField("websiteUrl", e.target.value)} error={errors.websiteUrl} />
            <InputField id="scam-phone" label="Phone Number (Optional)" placeholder="+91 90000 00000" value={form.phoneNumber} onChange={(e) => updateField("phoneNumber", e.target.value)} error={errors.phoneNumber} />
          </div>
          {errors.contact && <p className="text-xs font-medium text-[#FF6B85]">{errors.contact}</p>}
          <TextareaField id="scam-description" label="Incident Description" rows={5} hint={`${form.description.length} characters (min 20)`} placeholder="Describe what happened..." value={form.description} onChange={(e) => updateField("description", e.target.value)} error={errors.description} />

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#C8D4EA]">
              <Paperclip className="h-3.5 w-3.5 text-[#00D9FF]" />
              Optional Evidence (PNG, JPG, PDF, TXT — max 5 MB)
            </label>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf,.txt"
              onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
              className="block w-full rounded-xl border border-[#9CAAC2]/18 bg-[#0B1326] px-3 py-2 text-xs text-[#9CAAC2] file:mr-3 file:rounded-lg file:border-0 file:bg-[#635BFF]/25 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#00D9FF]/25 bg-[#00D9FF]/8 px-4 py-3 text-xs text-[#9CAAC2]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00D9FF]" />
            <p>
              <strong>Privacy Notice:</strong> Never include passwords, OTPs, or card numbers.
              Reports are <strong>never</strong> automatically submitted to any government portal.
            </p>
          </div>

          <div className="flex justify-end border-t border-[#9CAAC2]/12 pt-5">
            <Button type="submit" variant="primary" size="lg" loading={submitting}>
              {!submitting && <FileWarning className="h-4 w-4" />}
              {submitting ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#9CAAC2]/12 px-6 py-4">
          <span className="flex items-center gap-2 text-base font-bold text-white">
            <Clock className="h-4 w-4 text-[#00D9FF]" /> My Reports
          </span>
          <span className="text-xs text-[#9CAAC2]">{myReports.total} total</span>
        </div>

        {reportsLoading ? (
          <div className="flex justify-center py-10 text-sm text-[#9CAAC2]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#00D9FF]" /> Loading...
          </div>
        ) : myReports.items.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#9CAAC2]">No scam reports submitted yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#9CAAC2]/12 bg-[#0B1326]/80 text-[11px] uppercase tracking-wider text-[#9CAAC2]">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Scam Type</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#9CAAC2]/12">
                {myReports.items.map((r) => {
                  const b = STATUS_BADGE[r.status] || STATUS_BADGE.pending;
                  return (
                    <tr key={r.id} className="hover:bg-white/4">
                      <td className="px-6 py-4 font-mono text-xs font-bold text-[#00D9FF]">#{r.id}</td>
                      <td className="px-6 py-4 text-white">{r.scam_type}</td>
                      <td className="px-6 py-4 text-xs text-[#9CAAC2]">{r.incident_date}</td>
                      <td className="px-6 py-4">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${b.style}`}>{b.label}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => setSelectedReport(r)}>
                            <Eye className="h-3.5 w-3.5" /> View
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => downloadComplaintPdf(r, country)}>
                            <Download className="h-3.5 w-3.5" /> PDF
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {myReports.total_pages > 1 && (
          <div className="flex items-center justify-between border-t border-[#9CAAC2]/12 px-6 py-3 text-xs text-[#9CAAC2]">
            <span>Page {myReports.page} of {myReports.total_pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={myReports.page <= 1} onClick={() => loadMyReports(myReports.page - 1)}>
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button variant="outline" size="sm" disabled={myReports.page >= myReports.total_pages} onClick={() => loadMyReports(myReports.page + 1)}>
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal isOpen={Boolean(selectedReport)} onClose={() => setSelectedReport(null)} title={selectedReport ? `Report #${selectedReport.id}` : ""} subtitle={selectedReport?.scam_type || ""}>
        {selectedReport && (
          <div className="space-y-4 text-sm">
            <div className="space-y-2.5 rounded-xl border border-[#9CAAC2]/14 bg-[#0B1326]/80 p-4">
              <p className="text-xs text-[#9CAAC2]">Incident Date: <strong className="text-white">{selectedReport.incident_date}</strong></p>
              {selectedReport.website_url && <p className="break-all font-mono text-xs text-[#00D9FF]">{selectedReport.website_url}</p>}
              {selectedReport.phone_number && <p className="font-mono text-xs text-white">{selectedReport.phone_number}</p>}
              <p className="whitespace-pre-wrap text-[#C8D4EA]">{selectedReport.description}</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-[#FFB547]/30 bg-[#FFB547]/10 px-3 py-2 text-xs text-[#FFD08A]">
                <ShieldAlert className="h-4 w-4 shrink-0" /> Unverified until reviewed.
              </div>
              <Button variant="primary" size="sm" onClick={() => downloadComplaintPdf(selectedReport, country)}>
                <Download className="h-3.5 w-3.5" /> Download PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.main>
  );
}
