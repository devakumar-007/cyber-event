import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle, BookOpenCheck, BrainCircuit, CheckCircle2, ChevronLeft, ChevronRight,
  Clock, Eye, FileWarning, HelpCircle, LayoutDashboard, Link2, Loader2, LogOut,
  Menu, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, Trophy, Users,
} from "lucide-react";
import Card from "../components/Card";
import StatCard from "../components/StatCard";
import Sidebar from "../components/Sidebar";
import AdminModerationPanel from "../components/AdminModerationPanel";
import Button from "../components/Button";
import Modal from "../components/Modal";
import { DistributionChart, TimelineChart } from "../components/AnalyticsCharts";
import { InputField, SelectField, TextareaField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import { AWARENESS_CATEGORIES, QUIZ_CATEGORIES, SCAM_TYPES } from "../data/mockData";
import {
  createAdminAwareness, createAdminQuizQuestion, deleteAdminAwareness, deleteAdminQuizQuestion,
  extractApiError, fetchAdminOverviewAnalytics, fetchAdminQuizAnalytics, fetchAdminQuizQuestions,
  fetchAdminReports, fetchAdminScamAnalytics, fetchAdminUrlAnalytics, fetchAdminUsers,
  fetchAwarenessContent, updateAdminAwareness, updateAdminQuizQuestion, updateAdminReportStatus,
  updateAdminUserRole,
} from "../services/api";

const REPORT_BADGE = {
  pending: { label: "Pending", style: "border-[#FFB547]/40 bg-[#FFB547]/12 text-[#FFB547]" },
  reviewed: { label: "Reviewed", style: "border-[#00D9FF]/40 bg-[#00D9FF]/12 text-[#00D9FF]" },
  resolved: { label: "Resolved", style: "border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]" },
};

const EMPTY_ARTICLE = { title: "", category: AWARENESS_CATEGORIES[0], description: "", content: "" };
const EMPTY_QUESTION = { question: "", option_a: "", option_b: "", option_c: "", option_d: "", correct_option: "A", explanation: "", category: QUIZ_CATEGORIES[0] };

export default function AdminDashboard() {
  const { user: currentAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [globalError, setGlobalError] = useState("");

  const [overview, setOverview] = useState({ total_users: 0, total_scam_reports: 0, pending_scam_reports: 0, resolved_scam_reports: 0, total_urls_analyzed: 0, total_quiz_attempts: 0 });
  const [scamAnalytics, setScamAnalytics] = useState({ by_category: {} });
  const [urlAnalytics, setUrlAnalytics] = useState({ total: 0, low_risk: 0, medium_risk: 0, high_risk: 0, unknown: 0, over_time: [] });
  const [quizAnalytics, setQuizAnalytics] = useState({ total_attempts: 0, unique_participants: 0, average_score: 0, highest_score: 0, score_distribution: {}, over_time: [] });
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [usersData, setUsersData] = useState({ items: [], page: 1, total_pages: 1 });
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [roleConfirm, setRoleConfirm] = useState(null);

  const [reportsData, setReportsData] = useState({ items: [], page: 1, total_pages: 1, summary: { pending: 0, reviewed: 0, resolved: 0 } });
  const [reportSearch, setReportSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);

  const [articles, setArticles] = useState([]);
  const [articleSearch, setArticleSearch] = useState("");
  const [articleCat, setArticleCat] = useState("");
  const [articleModal, setArticleModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [articleForm, setArticleForm] = useState(EMPTY_ARTICLE);
  const [deleteArticleTarget, setDeleteArticleTarget] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [questionCat, setQuestionCat] = useState("");
  const [questionModal, setQuestionModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [questionForm, setQuestionForm] = useState(EMPTY_QUESTION);
  const [deleteQuestionTarget, setDeleteQuestionTarget] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const [ov, sc, ur, qz] = await Promise.all([fetchAdminOverviewAnalytics(), fetchAdminScamAnalytics(), fetchAdminUrlAnalytics(), fetchAdminQuizAnalytics()]);
      setOverview(ov); setScamAnalytics(sc); setUrlAnalytics(ur); setQuizAnalytics(qz);
    } catch (err) { setGlobalError(extractApiError(err, "Unable to load analytics.")); }
    finally { setAnalyticsLoading(false); }
  }, []);

  const loadUsers = useCallback(async (page = 1) => {
    try {
      const p = { page, page_size: 8 };
      if (userSearch.trim()) p.search = userSearch.trim();
      if (userRoleFilter) p.role = userRoleFilter;
      setUsersData(await fetchAdminUsers(p));
    } catch (err) { setGlobalError(extractApiError(err, "Unable to load users.")); }
  }, [userSearch, userRoleFilter]);

  const loadReports = useCallback(async (page = 1) => {
    try {
      const p = { page, page_size: 8 };
      if (statusFilter) p.status = statusFilter;
      if (typeFilter) p.scam_type = typeFilter;
      if (reportSearch.trim()) p.search = reportSearch.trim();
      setReportsData(await fetchAdminReports(p));
    } catch (err) { setGlobalError(extractApiError(err, "Unable to load reports.")); }
  }, [reportSearch, statusFilter, typeFilter]);

  const loadArticles = useCallback(async () => {
    try {
      const p = { page: 1, page_size: 50 };
      if (articleCat) p.category = articleCat;
      if (articleSearch.trim()) p.search = articleSearch.trim();
      setArticles((await fetchAwarenessContent(p)).items || []);
    } catch (err) { setGlobalError(extractApiError(err, "Unable to load guides.")); }
  }, [articleCat, articleSearch]);

  const loadQuestions = useCallback(async () => {
    try { setQuestions(await fetchAdminQuizQuestions(questionCat ? { category: questionCat } : {})); }
    catch (err) { setGlobalError(extractApiError(err, "Unable to load questions.")); }
  }, [questionCat]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);
  useEffect(() => { loadUsers(1); }, [loadUsers]);
  useEffect(() => { loadReports(1); }, [loadReports]);
  useEffect(() => { loadArticles(); }, [loadArticles]);
  useEffect(() => { loadQuestions(); }, [loadQuestions]);

  const sidebarItems = [
    { key: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
    { key: "users", label: "User Management", icon: Users, badge: overview.total_users },
    { key: "reports", label: "Scam Reports", icon: FileWarning, badge: overview.pending_scam_reports },
    { key: "url-analytics", label: "URL Analytics", icon: Link2 },
    { key: "quiz-analytics", label: "Quiz Analytics", icon: Trophy },
    { key: "content", label: "Awareness Content", icon: BookOpenCheck, badge: articles.length },
    { key: "quiz-questions", label: "Quiz Management", icon: BrainCircuit, badge: questions.length },
    { key: "moderation", label: "Moderation & Audit", icon: ShieldCheck },
  ];

  const handleRoleUpdate = async () => {
    if (!roleConfirm) return;
    try {
      const updated = await updateAdminUserRole(roleConfirm.user.id, roleConfirm.nextRole);
      setFeedback(`Updated ${updated.full_name} to ${updated.role}.`);
      setRoleConfirm(null);
      loadUsers(usersData.page);
    } catch (err) { setGlobalError(extractApiError(err)); }
  };

  const handleReportStatus = async (id, status) => {
    try {
      const u = await updateAdminReportStatus(id, status);
      setFeedback(`Report #${id} set to ${status}.`);
      if (selectedReport?.id === id) setSelectedReport(u);
      loadReports(reportsData.page); loadAnalytics();
    } catch (err) { setGlobalError(extractApiError(err)); }
  };

  const saveArticle = async (e) => {
    e.preventDefault();
    try {
      if (editingArticle) await updateAdminAwareness(editingArticle.id, articleForm);
      else await createAdminAwareness(articleForm);
      setFeedback("Awareness guide saved."); setArticleModal(false); loadArticles();
    } catch (err) { setGlobalError(extractApiError(err)); }
  };

  const saveQuestion = async (e) => {
    e.preventDefault();
    try {
      if (editingQuestion) await updateAdminQuizQuestion(editingQuestion.id, questionForm);
      else await createAdminQuizQuestion(questionForm);
      setFeedback("Quiz question saved."); setQuestionModal(false); loadQuestions();
    } catch (err) { setGlobalError(extractApiError(err)); }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">Admin Command</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">Platform Administration</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" loading={analyticsLoading} onClick={() => { loadAnalytics(); loadUsers(1); loadReports(1); loadArticles(); loadQuestions(); }}>
            {!analyticsLoading && <RefreshCw className="h-3.5 w-3.5" />} Refresh
          </Button>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileSidebarOpen(true)}>
            <Menu className="h-3.5 w-3.5" /> Menu
          </Button>
        </div>
      </div>

      <div className="flex gap-6">
        <Sidebar
          title="Admin Modules"
          items={sidebarItems}
          activeKey={activeTab}
          onSelect={setActiveTab}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          footerAction={
            <button type="button" onClick={async () => { await logout(); navigate("/login", { replace: true }); }} className="flex w-full items-center gap-2 rounded-xl border border-[#FF5470]/35 bg-[#FF5470]/12 px-3 py-2 text-xs font-semibold text-[#FF7E94] hover:bg-[#FF5470]/22 cursor-pointer">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          }
        />

        <div className="min-w-0 flex-1 space-y-6">
          {globalError && <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]"><AlertCircle className="h-4 w-4" />{globalError}</div>}
          {feedback && <div className="flex items-center gap-2 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs text-[#00E5A8]"><CheckCircle2 className="h-4 w-4" />{feedback}</div>}

          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard icon={Users} label="Registered Users" value={String(overview.total_users)} accent="blue" />
                <StatCard icon={FileWarning} label="Total Reports" value={String(overview.total_scam_reports)} accent="purple" />
                <StatCard icon={Clock} label="Pending Reports" value={String(overview.pending_scam_reports)} accent="amber" />
                <StatCard icon={ShieldCheck} label="Resolved Reports" value={String(overview.resolved_scam_reports)} accent="emerald" />
                <StatCard icon={Link2} label="URLs Analyzed" value={String(overview.total_urls_analyzed)} accent="cyan" />
                <StatCard icon={Trophy} label="Quiz Attempts" value={String(overview.total_quiz_attempts)} accent="purple" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <DistributionChart title="Scam Reports by Category" subtitle="Live MySQL aggregate" data={Object.entries(scamAnalytics.by_category || {}).map(([label, value]) => ({ label, value }))} />
                <DistributionChart title="URL Risk Distribution" subtitle="Live MySQL aggregate" data={[
                  { label: "Low Risk", value: urlAnalytics.low_risk, hex: "#00E5A8" },
                  { label: "Medium Risk", value: urlAnalytics.medium_risk, hex: "#FFB547" },
                  { label: "High Risk", value: urlAnalytics.high_risk, hex: "#FF5470" },
                  { label: "Unknown", value: urlAnalytics.unknown, hex: "#635BFF" },
                ]} />
              </div>
            </div>
          )}

          {activeTab === "users" && (
            <Card className="overflow-hidden">
              <div className="grid gap-3 border-b border-[#9CAAC2]/12 p-5 sm:grid-cols-12">
                <InputField id="au-s" icon={Search} placeholder="Search name or email..." className="sm:col-span-7" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
                <SelectField id="au-r" placeholder="All roles" className="sm:col-span-5" options={[{ value: "user", label: "User" }, { value: "admin", label: "Admin" }]} value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-[#9CAAC2]/12 bg-[#0B1326]/80 text-[11px] uppercase tracking-wider text-[#9CAAC2]">
                    <tr><th className="px-6 py-3">User</th><th className="px-6 py-3">Role</th><th className="px-6 py-3">Activity</th><th className="px-6 py-3 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#9CAAC2]/12">
                    {usersData.items.map((u) => {
                      const isSelf = u.id === currentAdmin?.id;
                      const nextRole = u.role === "admin" ? "user" : "admin";
                      return (
                        <tr key={u.id} className="hover:bg-white/4">
                          <td className="px-6 py-4"><p className="font-semibold text-white">{u.full_name}</p><p className="text-xs text-[#9CAAC2]">{u.email}</p></td>
                          <td className="px-6 py-4"><span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${u.role === "admin" ? "border-[#00D9FF]/40 bg-[#00D9FF]/12 text-[#00D9FF]" : "border-[#9CAAC2]/25 bg-white/5 text-[#9CAAC2]"}`}>{u.role}</span></td>
                          <td className="px-6 py-4 text-xs text-[#9CAAC2]">{u.reports_count} reports &middot; {u.url_scans_count} URLs &middot; {u.quiz_attempts_count} quizzes</td>
                          <td className="px-6 py-4 text-right"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => setSelectedUser(u)}><Eye className="h-3.5 w-3.5" /></Button><Button variant={nextRole === "admin" ? "secondary" : "danger"} size="sm" disabled={isSelf} onClick={() => setRoleConfirm({ user: u, nextRole })}>Make {nextRole}</Button></div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeTab === "reports" && (
            <Card className="overflow-hidden">
              <div className="grid gap-3 border-b border-[#9CAAC2]/12 p-5 md:grid-cols-12">
                <InputField id="ar-s" icon={Search} placeholder="Search reports..." className="md:col-span-5" value={reportSearch} onChange={(e) => setReportSearch(e.target.value)} />
                <SelectField id="ar-st" placeholder="All statuses" className="md:col-span-3" options={[{ value: "pending", label: "Pending" }, { value: "reviewed", label: "Reviewed" }, { value: "resolved", label: "Resolved" }]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} />
                <SelectField id="ar-ty" placeholder="All types" className="md:col-span-4" options={SCAM_TYPES} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-[#9CAAC2]/12 bg-[#0B1326]/80 text-[11px] uppercase tracking-wider text-[#9CAAC2]">
                    <tr><th className="px-6 py-3">ID</th><th className="px-6 py-3">Reporter</th><th className="px-6 py-3">Type</th><th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">View</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#9CAAC2]/12">
                    {reportsData.items.map((r) => (
                      <tr key={r.id} className="hover:bg-white/4">
                        <td className="px-6 py-4 font-mono text-xs text-[#00D9FF]">#{r.id}</td>
                        <td className="px-6 py-4 text-white">{r.reporter_name}</td>
                        <td className="px-6 py-4 text-[#9CAAC2]">{r.scam_type}</td>
                        <td className="px-6 py-4">
                          <select value={r.status} onChange={(e) => handleReportStatus(r.id, e.target.value)} className={`rounded-full border bg-[#111A30] px-3 py-1 text-xs font-semibold cursor-pointer ${(REPORT_BADGE[r.status] || REPORT_BADGE.pending).style}`}>
                            <option value="pending">Pending</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-right"><Button variant="outline" size="sm" onClick={() => setSelectedReport(r)}><Eye className="h-3.5 w-3.5" /></Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeTab === "url-analytics" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <StatCard icon={Link2} label="Total" value={String(urlAnalytics.total)} accent="blue" />
                <StatCard icon={ShieldCheck} label="Low" value={String(urlAnalytics.low_risk)} accent="emerald" />
                <StatCard icon={Clock} label="Medium" value={String(urlAnalytics.medium_risk)} accent="amber" />
                <StatCard icon={FileWarning} label="High" value={String(urlAnalytics.high_risk)} accent="danger" />
                <StatCard icon={HelpCircle} label="Unknown" value={String(urlAnalytics.unknown)} accent="purple" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <DistributionChart title="Risk Distribution" data={[{ label: "Low Risk", value: urlAnalytics.low_risk, hex: "#00E5A8" }, { label: "Medium Risk", value: urlAnalytics.medium_risk, hex: "#FFB547" }, { label: "High Risk", value: urlAnalytics.high_risk, hex: "#FF5470" }, { label: "Unknown", value: urlAnalytics.unknown, hex: "#635BFF" }]} />
                <TimelineChart title="Analysis Over Time" points={urlAnalytics.over_time} />
              </div>
            </div>
          )}

          {activeTab === "quiz-analytics" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={BrainCircuit} label="Attempts" value={String(quizAnalytics.total_attempts)} accent="blue" />
                <StatCard icon={Trophy} label="Avg Score" value={`${quizAnalytics.average_score}%`} accent="cyan" />
                <StatCard icon={ShieldCheck} label="Highest" value={`${quizAnalytics.highest_score}%`} accent="emerald" />
                <StatCard icon={Users} label="Participants" value={String(quizAnalytics.unique_participants)} accent="purple" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <DistributionChart title="Score Bands" data={Object.entries(quizAnalytics.score_distribution || {}).map(([label, value]) => ({ label, value }))} />
                <TimelineChart title="Attempts Over Time" points={quizAnalytics.over_time} />
              </div>
            </div>
          )}

          {activeTab === "content" && (
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#9CAAC2]/12 p-5">
                <div className="flex flex-wrap gap-3">
                  <InputField id="ac-s" icon={Search} placeholder="Search guides..." value={articleSearch} onChange={(e) => setArticleSearch(e.target.value)} />
                  <SelectField id="ac-c" placeholder="All categories" options={AWARENESS_CATEGORIES} value={articleCat} onChange={(e) => setArticleCat(e.target.value)} />
                </div>
                <Button variant="primary" size="sm" onClick={() => { setEditingArticle(null); setArticleForm(EMPTY_ARTICLE); setArticleModal(true); }}><Plus className="h-4 w-4" /> Create Guide</Button>
              </div>
              <div className="divide-y divide-[#9CAAC2]/12">
                {articles.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 hover:bg-white/4">
                    <div><p className="font-semibold text-white">{a.title}</p><p className="text-xs text-[#A855F7]">{a.category}</p></div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setEditingArticle(a); setArticleForm({ title: a.title, category: a.category, description: a.description, content: a.content }); setArticleModal(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteArticleTarget(a)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === "quiz-questions" && (
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#9CAAC2]/12 p-5">
                <SelectField id="aq-c" placeholder="All categories" options={QUIZ_CATEGORIES} value={questionCat} onChange={(e) => setQuestionCat(e.target.value)} />
                <Button variant="primary" size="sm" onClick={() => { setEditingQuestion(null); setQuestionForm(EMPTY_QUESTION); setQuestionModal(true); }}><Plus className="h-4 w-4" /> Add Question</Button>
              </div>
              <div className="divide-y divide-[#9CAAC2]/12">
                {questions.map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-white/4">
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">#{q.id} &middot; {q.question}</p><p className="text-xs text-[#9CAAC2]">{q.category} &middot; Answer: <strong className="text-[#00E5A8]">{q.correct_option}</strong></p></div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setEditingQuestion(q); setQuestionForm({ question: q.question, option_a: q.option_a, option_b: q.option_b, option_c: q.option_c, option_d: q.option_d, correct_option: q.correct_option, explanation: q.explanation, category: q.category }); setQuestionModal(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteQuestionTarget(q)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === "moderation" && (
            <AdminModerationPanel
              onNotify={(m) => setFeedback(m)}
              onError={(e) => setGlobalError(e)}
            />
          )}
        </div>
      </div>

      <Modal isOpen={Boolean(selectedUser)} onClose={() => setSelectedUser(null)} title={selectedUser?.full_name || "User"} subtitle={selectedUser?.email || ""}>
        {selectedUser && <div className="space-y-2 text-sm text-[#C8D4EA]"><p>Role: <strong className="capitalize text-[#00D9FF]">{selectedUser.role}</strong></p><p>Reports: {selectedUser.reports_count} | URLs: {selectedUser.url_scans_count} | Quizzes: {selectedUser.quiz_attempts_count}</p></div>}
      </Modal>
      <Modal isOpen={Boolean(roleConfirm)} onClose={() => setRoleConfirm(null)} title="Confirm Role Change">
        {roleConfirm && <div className="space-y-4 text-sm text-[#C8D4EA]"><p>Change <strong className="text-white">{roleConfirm.user.full_name}</strong> to <strong className="text-[#00D9FF]">{roleConfirm.nextRole}</strong>?</p><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setRoleConfirm(null)}>Cancel</Button><Button variant="primary" onClick={handleRoleUpdate}>Confirm</Button></div></div>}
      </Modal>
      <Modal isOpen={Boolean(selectedReport)} onClose={() => setSelectedReport(null)} title={selectedReport ? `Report #${selectedReport.id}` : ""}>
        {selectedReport && <div className="space-y-3 text-sm text-[#C8D4EA]"><p>Type: <strong className="text-white">{selectedReport.scam_type}</strong></p>{selectedReport.website_url && <p className="break-all font-mono text-xs text-[#00D9FF]">{selectedReport.website_url}</p>}<p className="whitespace-pre-wrap">{selectedReport.description}</p></div>}
      </Modal>
      <Modal isOpen={articleModal} onClose={() => setArticleModal(false)} title={editingArticle ? "Edit Guide" : "Create Guide"}>
        <form onSubmit={saveArticle} className="space-y-3.5">
          <InputField id="m-at" label="Title" value={articleForm.title} onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })} />
          <SelectField id="m-ac" label="Category" options={AWARENESS_CATEGORIES} value={articleForm.category} onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })} />
          <TextareaField id="m-ad" label="Description" rows={2} value={articleForm.description} onChange={(e) => setArticleForm({ ...articleForm, description: e.target.value })} />
          <TextareaField id="m-acon" label="Content" rows={5} value={articleForm.content} onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setArticleModal(false)}>Cancel</Button><Button type="submit" variant="primary">Save</Button></div>
        </form>
      </Modal>
      <Modal isOpen={Boolean(deleteArticleTarget)} onClose={() => setDeleteArticleTarget(null)} title="Delete Guide">
        <div className="space-y-4 text-sm text-[#C8D4EA]"><p>Delete <strong className="text-white">{deleteArticleTarget?.title}</strong>?</p><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDeleteArticleTarget(null)}>Cancel</Button><Button variant="danger" onClick={async () => { await deleteAdminAwareness(deleteArticleTarget.id); setDeleteArticleTarget(null); loadArticles(); }}>Delete</Button></div></div>
      </Modal>
      <Modal isOpen={questionModal} onClose={() => setQuestionModal(false)} title={editingQuestion ? "Edit Question" : "Add Question"}>
        <form onSubmit={saveQuestion} className="space-y-3">
          <TextareaField id="mq-t" label="Question" rows={2} value={questionForm.question} onChange={(e) => setQuestionForm({ ...questionForm, question: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <InputField id="mq-a" label="Option A" value={questionForm.option_a} onChange={(e) => setQuestionForm({ ...questionForm, option_a: e.target.value })} />
            <InputField id="mq-b" label="Option B" value={questionForm.option_b} onChange={(e) => setQuestionForm({ ...questionForm, option_b: e.target.value })} />
            <InputField id="mq-c" label="Option C" value={questionForm.option_c} onChange={(e) => setQuestionForm({ ...questionForm, option_c: e.target.value })} />
            <InputField id="mq-d" label="Option D" value={questionForm.option_d} onChange={(e) => setQuestionForm({ ...questionForm, option_d: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField id="mq-cor" label="Correct Option" options={["A", "B", "C", "D"]} value={questionForm.correct_option} onChange={(e) => setQuestionForm({ ...questionForm, correct_option: e.target.value })} />
            <SelectField id="mq-cat" label="Category" options={QUIZ_CATEGORIES} value={questionForm.category} onChange={(e) => setQuestionForm({ ...questionForm, category: e.target.value })} />
          </div>
          <TextareaField id="mq-exp" label="Explanation" rows={2} value={questionForm.explanation} onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setQuestionModal(false)}>Cancel</Button><Button type="submit" variant="primary">Save</Button></div>
        </form>
      </Modal>
      <Modal isOpen={Boolean(deleteQuestionTarget)} onClose={() => setDeleteQuestionTarget(null)} title="Delete Question">
        <div className="space-y-4 text-sm text-[#C8D4EA]"><p>Delete question #{deleteQuestionTarget?.id}?</p><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDeleteQuestionTarget(null)}>Cancel</Button><Button variant="danger" onClick={async () => { await deleteAdminQuizQuestion(deleteQuestionTarget.id); setDeleteQuestionTarget(null); loadQuestions(); }}>Delete</Button></div></div>
      </Modal>
    </motion.main>
  );
}
