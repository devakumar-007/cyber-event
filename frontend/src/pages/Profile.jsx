import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Mail,
  Settings,
  Shield,
  Trophy,
  User,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import {
  extractApiError,
  fetchMyQuizAttempts,
  fetchMyReports,
  fetchUserBadges,
  fetchUserProfile,
} from "../services/api";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState(user);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [badges, setBadges] = useState([]);
  const [quizHistory, setQuizHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchUserProfile(),
      fetchUserBadges(),
      fetchMyQuizAttempts({ page: 1, page_size: 5 }),
      fetchMyReports({ page: 1, page_size: 5 }),
    ]).then(([pf, bg, qz, rp]) => {
      if (!active) return;
      if (pf.status === "fulfilled") { setProfile(pf.value); setFullName(pf.value.full_name || ""); }
      if (bg.status === "fulfilled") setBadges(bg.value || []);
      if (qz.status === "fulfilled") setQuizHistory(qz.value?.items || []);
      if (rp.status === "fulfilled") setReports(rp.value?.items || []);
    });
    return () => { active = false; };
  }, []);

  const name = profile?.full_name || user?.full_name || "Analyst";
  const initials = name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault(); setErr(""); setSaved("");
    if (fullName.trim().length < 2) { setErr("Full name must be at least 2 characters."); return; }
    setSaving(true);
    try {
      const updated = await updateProfile(fullName.trim());
      setProfile(updated);
      setSaved("Profile updated successfully.");
    } catch (error) {
      setErr(extractApiError(error, "Unable to update profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">Account Overview</p>
          <h1 className="mt-1.5 text-3xl font-extrabold text-white">Your Profile</h1>
        </div>
        <Link to="/settings">
          <Button variant="secondary" size="sm">
            <Settings className="h-4 w-4" /> Privacy &amp; Settings
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="h-fit p-6 text-center lg:col-span-4">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[#635BFF] via-[#A855F7] to-[#00D9FF] text-2xl font-black text-white">
            {initials}
          </div>
          <h2 className="mt-4 text-xl font-bold text-white">{name}</h2>
          <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#00D9FF]/35 bg-[#00D9FF]/12 px-3 py-0.5 text-xs font-semibold capitalize text-[#00D9FF]">
            <Shield className="h-3.5 w-3.5" /> {profile?.role || user?.role || "user"}
          </span>
          <div className="mt-6 space-y-2.5 border-t border-[#9CAAC2]/12 pt-5 text-left text-xs text-[#9CAAC2]">
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#00D9FF]" /> <span className="truncate">{profile?.email || user?.email}</span></p>
            <p className="flex items-center gap-2"><User className="h-4 w-4 text-[#A855F7]" /> Account #{profile?.id || user?.id}</p>
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-white">Edit Profile</h3>
            {err && <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]"><AlertCircle className="h-4 w-4" />{err}</div>}
            {saved && <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs text-[#00E5A8]"><CheckCircle2 className="h-4 w-4" />{saved}</div>}
            <form onSubmit={handleSave} className="mt-5 grid gap-4 sm:grid-cols-2">
              <InputField id="pf-name" label="Full Name" className="sm:col-span-2" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <InputField id="pf-email" label="Email (Read-only)" value={profile?.email || user?.email || ""} disabled />
              <InputField id="pf-role" label="Role (Server-managed)" value={profile?.role || user?.role || "user"} disabled />
              <div className="flex justify-end sm:col-span-2">
                <Button type="submit" variant="primary" loading={saving}>Save Changes</Button>
              </div>
            </form>
          </Card>

          {/* Learning Badges */}
          <Card className="p-6">
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <Award className="h-5 w-5 text-[#FFB547]" /> Achievements &amp; Badges
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {badges.map((b) => (
                <div
                  key={b.key}
                  className={`rounded-xl border p-3.5 text-xs ${
                    b.earned ? "border-[#00E5A8]/40 bg-[#00E5A8]/10" : "border-[#9CAAC2]/14 bg-[#0B1326]/50 opacity-60"
                  }`}
                >
                  <p className={`font-bold ${b.earned ? "text-[#00E5A8]" : "text-white"}`}>
                    {b.earned ? "★ " : ""}{b.title}
                  </p>
                  <p className="mt-1 text-[#9CAAC2]">{b.description}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Trophy className="h-4 w-4 text-[#00E5A8]" /> Recent Quiz History
          </h3>
          {quizHistory.length === 0 ? (
            <p className="mt-3 text-sm text-[#9CAAC2]">No quiz attempts recorded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#9CAAC2]/12">
              {quizHistory.map((q) => (
                <div key={q.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="text-[#C8D4EA]">{q.correct_answers}/{q.total_questions} correct &middot; {new Date(q.completed_at).toLocaleDateString()}</span>
                  <span className="font-mono font-bold text-[#00E5A8]">{Math.round(q.score)}%</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-white">Recent Scam Reports</h3>
          {reports.length === 0 ? (
            <p className="mt-3 text-sm text-[#9CAAC2]">No reports submitted yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#9CAAC2]/12">
              {reports.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="text-[#C8D4EA]">#{r.id} {r.scam_type}</span>
                  <span className="rounded-full border border-[#FFB547]/40 bg-[#FFB547]/10 px-2 py-0.5 capitalize text-[#FFB547]">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </motion.main>
  );
}
