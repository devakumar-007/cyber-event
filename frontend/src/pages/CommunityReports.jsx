import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  ThumbsUp,
  Users,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField, SelectField, TextareaField } from "../components/FormField";
import { SCAM_TYPES } from "../data/mockData";
import {
  createCommunityPost,
  extractApiError,
  fetchCommunityPosts,
  flagCommunityPost,
  voteCommunityPost,
} from "../services/api";

const STATUS_STYLE = {
  pending: "border-[#FFB547]/40 bg-[#FFB547]/12 text-[#FFB547]",
  approved: "border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]",
  flagged: "border-[#FF5470]/45 bg-[#FF5470]/12 text-[#FF7E94]",
};

export default function CommunityReports() {
  const [posts, setPosts] = useState([]);
  const [filterCat, setFilterCat] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [form, setForm] = useState({ title: "", category: "", scam_pattern: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const loadPosts = useCallback(async () => {
    try {
      const params = {};
      if (filterCat) params.category = filterCat;
      if (filterStatus) params.status = filterStatus;
      setPosts(await fetchCommunityPosts(params));
    } catch {
      setPosts([]);
    }
  }, [filterCat, filterStatus]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (form.title.trim().length < 6 || !form.category || form.description.trim().length < 20) {
      setErr("Fill title (6+ chars), category, and description (20+ chars).");
      return;
    }
    setSubmitting(true);
    try {
      await createCommunityPost({
        ...form,
        scam_pattern: form.scam_pattern.trim() || null,
      });
      setForm({ title: "", category: "", scam_pattern: "", description: "" });
      setMsg("Warning submitted with status 'Pending' for moderator review.");
      loadPosts();
    } catch (error) {
      setErr(extractApiError(error, "Unable to publish community warning."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
          Shared Awareness
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">Community Scam Intelligence</h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Share general scam patterns to warn others. All submissions remain unverified
          pending administrator moderation and never automatically become confirmed facts.
        </p>
      </div>

      {err && <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]"><AlertCircle className="h-4 w-4" />{err}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs text-[#00E5A8]"><CheckCircle2 className="h-4 w-4" />{msg}</div>}

      <Card className="p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Users className="h-5 w-5 text-[#00D9FF]" /> Share a General Scam Warning
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <InputField id="cm-title" label="Warning Title" placeholder="e.g., Fake courier SMS demanding customs fee" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          <SelectField id="cm-cat" label="Category" options={SCAM_TYPES} placeholder="Select category" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
          <InputField id="cm-pat" label="Pattern / Tactic (Optional)" className="sm:col-span-2" placeholder="e.g., Shortened link + urgent 2-hour deadline" value={form.scam_pattern} onChange={(e) => setForm((p) => ({ ...p, scam_pattern: e.target.value }))} />
          <TextareaField id="cm-desc" label="Description (Do NOT include private individuals' names or credentials)" className="sm:col-span-2" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" variant="primary" loading={submitting}>Submit Warning</Button>
          </div>
        </form>
      </Card>

      <div className="flex flex-wrap gap-3">
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="rounded-xl border border-[#9CAAC2]/18 bg-[#141E35] px-3 py-2 text-xs text-white">
          <option value="">All Categories</option>
          {SCAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-xl border border-[#9CAAC2]/18 bg-[#141E35] px-3 py-2 text-xs text-white">
          <option value="">All Verification States</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending Review</option>
          <option value="flagged">Flagged</option>
        </select>
      </div>

      {posts.length === 0 ? (
        <Card className="py-12 text-center text-sm text-[#9CAAC2]">No community warnings posted yet.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <Card key={post.id} className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#00D9FF]">{post.category}</span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLE[post.status] || STATUS_STYLE.pending}`}>
                  {post.status}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{post.title}</h3>
              {post.scam_pattern && (
                <p className="rounded-lg bg-[#080D1B] px-3 py-1.5 font-mono text-[11px] text-[#A5A0FF]">
                  Pattern: {post.scam_pattern}
                </p>
              )}
              <p className="text-sm text-[#C8D4EA]">{post.description}</p>
              <div className="flex items-center justify-between border-t border-[#9CAAC2]/12 pt-3 text-xs">
                <span className="text-[#6E7E9B]">{new Date(post.created_at).toLocaleDateString()}</span>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={async () => { await voteCommunityPost(post.id); loadPosts(); }}
                    className="inline-flex items-center gap-1 text-[#00E5A8] hover:underline cursor-pointer"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> Helpful ({post.helpful_votes})
                  </button>
                  <button
                    type="button"
                    onClick={async () => { await flagCommunityPost(post.id); loadPosts(); }}
                    className="inline-flex items-center gap-1 text-[#9CAAC2] hover:text-[#FF5470] cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report Abuse
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </motion.main>
  );
}
