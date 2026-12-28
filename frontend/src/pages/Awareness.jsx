import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookOpenCheck,
  BriefcaseBusiness,
  CheckCircle2,
  KeyRound,
  Lock,
  MailWarning,
  Search,
  Share2,
  Shield,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { InputField } from "../components/FormField";
import { SkeletonCard } from "../components/Skeleton";
import { AWARENESS_CATEGORIES } from "../data/mockData";
import {
  extractApiError,
  fetchAwarenessContent,
  fetchLearningProgress,
  updateLearningProgress,
} from "../services/api";

const ICONS = {
  "Phishing Scams": MailWarning,
  "UPI Payment Scams": Smartphone,
  "OTP Scams": KeyRound,
  "Fake Job Scams": BriefcaseBusiness,
  "Social Media Scams": Share2,
  "Online Shopping Scams": ShoppingBag,
  "Password Security": Lock,
  "Cyber Privacy": Shield,
};

const LEVELS = ["All", "beginner", "intermediate", "advanced"];

export default function Awareness() {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("All");
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState({ items: [], total: 0 });
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page: 1, page_size: 24 };
      if (selectedCategory) params.category = selectedCategory;
      if (searchTerm.trim()) params.search = searchTerm.trim();
      const [contentRes, progRes] = await Promise.allSettled([
        fetchAwarenessContent(params),
        fetchLearningProgress(),
      ]);
      if (contentRes.status === "fulfilled") setData(contentRes.value);
      else setError(extractApiError(contentRes.reason, "Unable to load awareness guides."));

      if (progRes.status === "fulfilled") {
        const map = {};
        for (const p of progRes.value || []) map[p.awareness_content_id] = p;
        setProgressMap(map);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchTerm]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const getLevel = (articleId) => {
    if (progressMap[articleId]?.level) return progressMap[articleId].level;
    const cycle = ["beginner", "intermediate", "advanced"];
    return cycle[articleId % 3];
  };

  const toggleProgress = async (articleId, field) => {
    const existing = progressMap[articleId] || { completed: false, bookmarked: false, level: getLevel(articleId) };
    const nextVal = !existing[field];
    setProgressMap((prev) => ({ ...prev, [articleId]: { ...existing, [field]: nextVal } }));
    try {
      await updateLearningProgress(articleId, { [field]: nextVal, level: existing.level });
    } catch {
      loadContent();
    }
  };

  const filteredItems = data.items.filter((article) => {
    const prog = progressMap[article.id];
    if (showBookmarkedOnly && !prog?.bookmarked) return false;
    if (selectedLevel !== "All" && getLevel(article.id) !== selectedLevel) return false;
    return true;
  });

  const completedCount = data.items.filter((a) => progressMap[a.id]?.completed).length;

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00E5A8]">
            Cyber Awareness Learning Center
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
            Structured Safety Lessons
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#9CAAC2]">
            Track completed lessons, bookmark important guides, and filter by
            skill level.
          </p>
        </div>
        <div className="rounded-xl border border-[#00E5A8]/35 bg-[#00E5A8]/10 px-4 py-2 text-xs font-bold text-[#00E5A8]">
          Progress: {completedCount} / {data.items.length} Completed
        </div>
      </div>

      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[240px] flex-1 max-w-md">
            <InputField id="awareness-search" icon={Search} placeholder="Search lessons..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="rounded-xl border border-[#9CAAC2]/18 bg-[#0B1326] px-3 py-2.5 text-xs capitalize text-white"
          >
            {LEVELS.map((l) => <option key={l} value={l}>{l === "All" ? "All Levels" : l}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setShowBookmarkedOnly((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
              showBookmarkedOnly
                ? "border-[#FFB547] bg-[#FFB547]/15 text-[#FFB547]"
                : "border-[#9CAAC2]/18 bg-white/5 text-[#9CAAC2] hover:text-white"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Bookmarked
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              selectedCategory === ""
                ? "border-[#00D9FF] bg-[#00D9FF]/18 text-white"
                : "border-[#9CAAC2]/18 bg-white/5 text-[#9CAAC2] hover:text-white"
            }`}
          >
            All Categories
          </button>
          {AWARENESS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat
                  ? "border-[#00D9FF] bg-[#00D9FF]/18 text-white"
                  : "border-[#9CAAC2]/18 bg-white/5 text-[#9CAAC2] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-sm text-[#FF7E94]">
          <AlertCircle className="h-5 w-5 shrink-0" /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="py-16 text-center text-sm text-[#9CAAC2]">No lessons matched your filters.</Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((article) => {
            const Icon = ICONS[article.category] || BookOpenCheck;
            const prog = progressMap[article.id] || {};
            const level = getLevel(article.id);
            return (
              <Card key={article.id} hover className="flex h-full flex-col p-6">
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#635BFF]/40 bg-[#635BFF]/15 text-[#00D9FF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="rounded-full border border-[#A855F7]/35 bg-[#A855F7]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#D8B4FE]">
                      {article.category}
                    </span>
                    <span className="rounded-full border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-2 py-0.5 text-[10px] capitalize text-[#00D9FF]">
                      {level}
                    </span>
                  </div>
                </div>
                <h2 className="text-lg font-bold text-white">{article.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#9CAAC2]">
                  {article.description}
                </p>
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#9CAAC2]/12 pt-4">
                  <button
                    type="button"
                    onClick={() => toggleProgress(article.id, "completed")}
                    className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                      prog.completed ? "text-[#00E5A8]" : "text-[#9CAAC2] hover:text-white"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {prog.completed ? "Done" : "Mark Done"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleProgress(article.id, "bookmarked")}
                    aria-label="Bookmark lesson"
                    className={`cursor-pointer ${prog.bookmarked ? "text-[#FFB547]" : "text-[#6E7E9B] hover:text-white"}`}
                  >
                    <Bookmark className="h-4 w-4" fill={prog.bookmarked ? "currentColor" : "none"} />
                  </button>
                  <Link to={`/awareness/${article.id}`}>
                    <Button variant="secondary" size="sm">
                      Read <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </motion.main>
  );
}
