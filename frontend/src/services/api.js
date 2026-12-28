import axios from "axios";

const TOKEN_STORAGE_KEY = "cybershield_access_token";

const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

const apiBaseUrl = rawBaseUrl.endsWith("/api")
  ? rawBaseUrl
  : `${rawBaseUrl}/api`;

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || "";
    const isAuthCredentialCall =
      reqUrl.includes("/auth/login") || reqUrl.includes("/auth/signup");

    if (status === 401 && !isAuthCredentialCall && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = "Something went wrong. Please try again.") {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (first?.msg) return first.msg;
  }
  if (!error?.response) {
    return "Unable to reach the backend server. Ensure FastAPI is running on port 8000.";
  }
  return fallback;
}

// Health
export async function checkBackendHealth() {
  const response = await apiClient.get("/health");
  return response.data;
}

// Auth
export async function signupUser(payload) {
  const response = await apiClient.post("/auth/signup", payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await apiClient.post("/auth/login", payload);
  return response.data;
}

export async function logoutUser() {
  const response = await apiClient.post("/auth/logout");
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get("/auth/me");
  return response.data;
}

// Profile
export async function fetchUserProfile() {
  const response = await apiClient.get("/users/profile");
  return response.data;
}

export async function updateUserProfile(payload) {
  const response = await apiClient.put("/users/profile", payload);
  return response.data;
}

// Awareness / Reports / Quiz / URL Analysis
export async function fetchAwarenessContent(params = {}) {
  const response = await apiClient.get("/awareness", { params });
  return response.data;
}

export async function fetchAwarenessById(contentId) {
  const response = await apiClient.get(`/awareness/${contentId}`);
  return response.data;
}

export async function createAdminAwareness(payload) {
  const response = await apiClient.post("/admin/awareness", payload);
  return response.data;
}

export async function updateAdminAwareness(contentId, payload) {
  const response = await apiClient.put(`/admin/awareness/${contentId}`, payload);
  return response.data;
}

export async function deleteAdminAwareness(contentId) {
  await apiClient.delete(`/admin/awareness/${contentId}`);
}

export async function submitScamReport(payload) {
  const response = await apiClient.post("/scam-reports", payload);
  return response.data;
}

export async function fetchMyReports(params = {}) {
  const response = await apiClient.get("/scam-reports/my-reports", { params });
  return response.data;
}

export async function fetchScamReports(params = {}) {
  const response = await apiClient.get("/scam-reports", { params });
  return response.data;
}

export async function fetchAdminReports(params = {}) {
  const response = await apiClient.get("/admin/scam-reports", { params });
  return response.data;
}

export async function fetchAdminReportById(reportId) {
  const response = await apiClient.get(`/admin/scam-reports/${reportId}`);
  return response.data;
}

export async function updateAdminReportStatus(reportId, status) {
  const response = await apiClient.patch(
    `/admin/scam-reports/${reportId}/status`,
    { status }
  );
  return response.data;
}

export async function fetchQuizQuestions(params = {}) {
  const response = await apiClient.get("/quiz/questions", { params });
  return response.data;
}

export async function submitQuiz(answers) {
  const response = await apiClient.post("/quiz/submit", { answers });
  return response.data;
}

export async function fetchMyQuizAttempts(params = {}) {
  const response = await apiClient.get("/quiz/my-attempts", { params });
  return response.data;
}

export async function submitUrlAnalysis(payload) {
  const response = await apiClient.post("/url-analysis", payload);
  return response.data;
}

export async function fetchUrlAnalysisHistory(params = {}) {
  const response = await apiClient.get("/url-analysis/history", { params });
  return response.data;
}

// Admin Analytics
export async function fetchAdminOverviewAnalytics() {
  const response = await apiClient.get("/admin/analytics/overview");
  return response.data;
}

export async function fetchAdminScamAnalytics(params = {}) {
  const response = await apiClient.get("/admin/analytics/scam-reports", { params });
  return response.data;
}

export async function fetchAdminUrlAnalytics(params = {}) {
  const response = await apiClient.get("/admin/analytics/url-analysis", { params });
  return response.data;
}

export async function fetchAdminQuizAnalytics(params = {}) {
  const response = await apiClient.get("/admin/analytics/quiz-performance", { params });
  return response.data;
}

// Admin User Management
export async function fetchAdminUsers(params = {}) {
  const response = await apiClient.get("/admin/users", { params });
  return response.data;
}

export async function fetchAdminUserById(userId) {
  const response = await apiClient.get(`/admin/users/${userId}`);
  return response.data;
}

export async function updateAdminUserRole(userId, role) {
  const response = await apiClient.patch(`/admin/users/${userId}/role`, { role });
  return response.data;
}

// Admin Quiz Question Management
export async function fetchAdminQuizQuestions(params = {}) {
  const response = await apiClient.get("/admin/quiz/questions", { params });
  return response.data;
}

export async function createAdminQuizQuestion(payload) {
  const response = await apiClient.post("/admin/quiz/questions", payload);
  return response.data;
}

export async function updateAdminQuizQuestion(questionId, payload) {
  const response = await apiClient.put(`/admin/quiz/questions/${questionId}`, payload);
  return response.data;
}

export async function deleteAdminQuizQuestion(questionId) {
  await apiClient.delete(`/admin/quiz/questions/${questionId}`);
}

// Evidence Uploads
export async function uploadReportEvidence(reportId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiClient.post(`/scam-reports/${reportId}/evidence`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function fetchReportEvidence(reportId) {
  const response = await apiClient.get(`/scam-reports/${reportId}/evidence`);
  return response.data;
}

// Security Scanners (Email, SMS, QR, Leakage Text)
export async function scanEmailContent(payload) {
  const response = await apiClient.post("/scanners/email", payload);
  return response.data;
}

export async function scanSmsContent(payload) {
  const response = await apiClient.post("/scanners/sms", payload);
  return response.data;
}

export async function inspectQrPayload(decoded_payload) {
  const response = await apiClient.post("/scanners/qr-inspect", { decoded_payload });
  return response.data;
}

export async function scanLeakageText(content) {
  const response = await apiClient.post("/scanners/leakage-text", { content });
  return response.data;
}

export async function fetchRecentScans(limit = 10) {
  const response = await apiClient.get("/scanners/recent", { params: { limit } });
  return response.data;
}

// AI Safety Assistant
export async function sendAssistantMessage(message) {
  const response = await apiClient.post("/assistant/chat", { message });
  return response.data;
}

// Scam Alerts
export async function fetchScamAlerts(params = {}) {
  const response = await apiClient.get("/alerts", { params });
  return response.data;
}

export async function createAdminAlert(payload) {
  const response = await apiClient.post("/admin/alerts", payload);
  return response.data;
}

export async function deleteAdminAlert(alertId) {
  await apiClient.delete(`/admin/alerts/${alertId}`);
}

// Phone Number Scam Reports
export async function submitPhoneReport(payload) {
  const response = await apiClient.post("/phone-reports", payload);
  return response.data;
}

export async function lookupPhoneNumber(number) {
  const response = await apiClient.get("/phone-reports/lookup", { params: { number } });
  return response.data;
}

export async function fetchTopPhoneReports() {
  const response = await apiClient.get("/phone-reports/top");
  return response.data;
}

export async function flagPhoneReport(reportId) {
  const response = await apiClient.post(`/phone-reports/${reportId}/flag`);
  return response.data;
}

export async function fetchAdminPhoneReports() {
  const response = await apiClient.get("/admin/phone-reports");
  return response.data;
}

export async function updateAdminPhoneStatus(reportId, status) {
  const response = await apiClient.patch(`/admin/phone-reports/${reportId}/status`, { status });
  return response.data;
}

// Community Scam Intelligence
export async function fetchCommunityPosts(params = {}) {
  const response = await apiClient.get("/community", { params });
  return response.data;
}

export async function createCommunityPost(payload) {
  const response = await apiClient.post("/community", payload);
  return response.data;
}

export async function voteCommunityPost(postId) {
  const response = await apiClient.post(`/community/${postId}/vote`);
  return response.data;
}

export async function flagCommunityPost(postId) {
  const response = await apiClient.post(`/community/${postId}/flag`);
  return response.data;
}

export async function moderateCommunityPost(postId, status) {
  const response = await apiClient.patch(`/admin/community/${postId}/status`, { status });
  return response.data;
}

// Learning Progress & Security Checklist
export async function fetchLearningProgress() {
  const response = await apiClient.get("/learning/progress");
  return response.data;
}

export async function updateLearningProgress(contentId, payload) {
  const response = await apiClient.put(`/learning/progress/${contentId}`, payload);
  return response.data;
}

export async function fetchSecurityChecklist() {
  const response = await apiClient.get("/checklist");
  return response.data;
}

export async function updateChecklistItem(itemKey, completed) {
  const response = await apiClient.put(`/checklist/${itemKey}`, { completed });
  return response.data;
}

// Account, Real Dashboard Summary, Preferences, Badges, Export, Delete
export async function fetchDashboardSummary() {
  const response = await apiClient.get("/account/dashboard-summary");
  return response.data;
}

export async function fetchUserBadges() {
  const response = await apiClient.get("/account/badges");
  return response.data;
}

export async function fetchAccountPreferences() {
  const response = await apiClient.get("/account/preferences");
  return response.data;
}

export async function updateAccountPreferences(payload) {
  const response = await apiClient.put("/account/preferences", payload);
  return response.data;
}

export async function exportAccountData() {
  const response = await apiClient.get("/account/export");
  return response.data;
}

export async function deleteAccount(confirmation) {
  const response = await apiClient.delete("/account/delete", { data: { confirmation } });
  return response.data;
}

// Admin Audit Logs
export async function fetchAdminAuditLogs(limit = 50) {
  const response = await apiClient.get("/admin/audit-logs", { params: { limit } });
  return response.data;
}

export { apiBaseUrl, TOKEN_STORAGE_KEY };
export default apiClient;
