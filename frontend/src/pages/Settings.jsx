import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Settings as SettingsIcon,
  Trash2,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField, SelectField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import {
  deleteAccount,
  exportAccountData,
  extractApiError,
  fetchAccountPreferences,
  updateAccountPreferences,
} from "../services/api";

const COUNTRIES = ["India", "United States", "United Kingdom", "Canada", "Australia", "Other"];

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState({
    country: "India",
    email_alerts: true,
    scam_alert_notifications: true,
    share_anonymized_stats: false,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [err, setErr] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchAccountPreferences().then(setPrefs).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setErr("");
    try {
      setPrefs(await updateAccountPreferences(prefs));
      setSavedMsg("Preferences saved.");
    } catch (error) {
      setErr(extractApiError(error, "Unable to save preferences."));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setErr("");
    try {
      const data = await exportAccountData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cybershield-my-data.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setErr(extractApiError(error, "Unable to export account data."));
    }
  };

  const handleDelete = async () => {
    setErr("");
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setErr("Type DELETE exactly to confirm permanent account deletion.");
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount(confirmText);
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setErr(extractApiError(error, "Unable to delete account."));
      setDeleting(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">
          Privacy &amp; Controls
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">Settings</h1>
      </div>

      {err && <div className="rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">{err}</div>}
      {savedMsg && <div className="flex items-center gap-2 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs text-[#00E5A8]"><CheckCircle2 className="h-4 w-4" />{savedMsg}</div>}

      <Card className="p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <SettingsIcon className="h-5 w-5 text-[#00D9FF]" /> Regional &amp; Privacy Preferences
        </h2>
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <SelectField
            id="st-country"
            label="Country (for official cybercrime reporting instructions)"
            options={COUNTRIES}
            value={prefs.country}
            onChange={(e) => setPrefs((p) => ({ ...p, country: e.target.value }))}
          />
          <label className="flex items-center gap-3 text-sm text-[#C8D4EA] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.email_alerts}
              onChange={(e) => setPrefs((p) => ({ ...p, email_alerts: e.target.checked }))}
              className="h-4 w-4 accent-[#00D9FF]"
            />
            Receive email updates on major verified scam advisories
          </label>
          <label className="flex items-center gap-3 text-sm text-[#C8D4EA] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.scam_alert_notifications}
              onChange={(e) => setPrefs((p) => ({ ...p, scam_alert_notifications: e.target.checked }))}
              className="h-4 w-4 accent-[#00D9FF]"
            />
            Show Scam Alert Center notifications in top bar
          </label>
          <label className="flex items-center gap-3 text-sm text-[#C8D4EA] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.share_anonymized_stats}
              onChange={(e) => setPrefs((p) => ({ ...p, share_anonymized_stats: e.target.checked }))}
              className="h-4 w-4 accent-[#00D9FF]"
            />
            Allow anonymized aggregate trend contribution (never raw inputs)
          </label>
          <div className="pt-2">
            <Button type="submit" variant="primary" loading={saving}>Save Preferences</Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-bold text-white">Export Your Data</h2>
        <p className="mt-1 text-sm text-[#9CAAC2]">
          Download a JSON copy of your account profile, scam reports, and quiz history.
        </p>
        <div className="mt-4">
          <Button variant="secondary" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export Account JSON
          </Button>
        </div>
      </Card>

      <Card className="border-[#FF5470]/40 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#FF5470]">
          <AlertTriangle className="h-5 w-5" /> Danger Zone — Delete Account
        </h2>
        <p className="mt-1 text-sm text-[#9CAAC2]">
          Permanently deletes your account, reports, checklist, and learning history.
          This action cannot be undone.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <InputField
            id="st-del"
            label='Type "DELETE" to confirm'
            placeholder="DELETE"
            className="flex-1"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
          <Button variant="outline" loading={deleting} onClick={handleDelete} className="border-[#FF5470]/50 text-[#FF7E94] hover:bg-[#FF5470]/20">
            <Trash2 className="h-4 w-4" /> Delete Account
          </Button>
        </div>
      </Card>
    </motion.main>
  );
}
