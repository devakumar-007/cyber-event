import { useCallback, useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import DataLeakageScanner from "./pages/DataLeakageScanner";
import Awareness from "./pages/Awareness";
import AwarenessDetail from "./pages/AwarenessDetail";
import LinkChecker from "./pages/LinkChecker";
import ReportScam from "./pages/ReportScam";
import Quiz from "./pages/Quiz";
import AdminDashboard from "./pages/AdminDashboard";
import Profile from "./pages/Profile";
import EmailScamDetector from "./pages/EmailScamDetector";
import SmsScamDetector from "./pages/SmsScamDetector";
import QrCodeScanner from "./pages/QrCodeScanner";
import PhoneNumberReports from "./pages/PhoneNumberReports";
import ScamAlertCenter from "./pages/ScamAlertCenter";
import CommunityReports from "./pages/CommunityReports";
import SecurityChecklist from "./pages/SecurityChecklist";
import AiSafetyAssistant from "./pages/AiSafetyAssistant";
import Settings from "./pages/Settings";
import { checkBackendHealth } from "./services/api";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppLayout({ apiState }) {
  const { pathname } = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isStandalone =
    pathname === "/" || pathname === "/login" || pathname === "/signup";

  return (
    <div className="relative flex min-h-screen flex-col bg-[#080D1B] text-[#EAF0FF]">
      {!isStandalone && (
        <>
          <div className="cs-grid pointer-events-none fixed inset-0 opacity-40" />
          <div className="pointer-events-none fixed -left-40 top-10 h-96 w-96 rounded-full bg-[#635BFF]/12 blur-[120px]" />
          <div className="pointer-events-none fixed -right-32 bottom-10 h-96 w-96 rounded-full bg-[#00D9FF]/10 blur-[120px]" />
          <Navbar
            apiState={apiState}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          />
        </>
      )}

      <div
        className={`relative z-10 flex flex-1 flex-col transition-all duration-300 ${
          !isStandalone ? (sidebarCollapsed ? "lg:pl-20" : "lg:pl-64") : ""
        }`}
      >
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />

            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

            {/* Security Tools */}
            <Route path="/scanner" element={<ProtectedRoute><DataLeakageScanner /></ProtectedRoute>} />
            <Route path="/link-checker" element={<ProtectedRoute><LinkChecker /></ProtectedRoute>} />
            <Route path="/email-detector" element={<ProtectedRoute><EmailScamDetector /></ProtectedRoute>} />
            <Route path="/sms-detector" element={<ProtectedRoute><SmsScamDetector /></ProtectedRoute>} />
            <Route path="/qr-scanner" element={<ProtectedRoute><QrCodeScanner /></ProtectedRoute>} />
            <Route path="/phone-reports" element={<ProtectedRoute><PhoneNumberReports /></ProtectedRoute>} />

            {/* Scam Intelligence */}
            <Route path="/report-scam" element={<ProtectedRoute><ReportScam /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><ScamAlertCenter /></ProtectedRoute>} />
            <Route path="/community" element={<ProtectedRoute><CommunityReports /></ProtectedRoute>} />

            {/* Learning Center */}
            <Route path="/awareness" element={<ProtectedRoute><Awareness /></ProtectedRoute>} />
            <Route path="/awareness/:contentId" element={<ProtectedRoute><AwarenessDetail /></ProtectedRoute>} />
            <Route path="/quiz" element={<ProtectedRoute><Quiz /></ProtectedRoute>} />
            <Route path="/checklist" element={<ProtectedRoute><SecurityChecklist /></ProtectedRoute>} />
            <Route path="/assistant" element={<ProtectedRoute><AiSafetyAssistant /></ProtectedRoute>} />

            {/* Account */}
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>

        {!isStandalone && <Footer />}
      </div>
    </div>
  );
}

export default function App() {
  const [apiState, setApiState] = useState({
    status: "loading",
    data: null,
    error: null,
    checkedAt: null,
  });

  const runHealthCheck = useCallback(async () => {
    setApiState((prev) => ({ ...prev, status: "loading", error: null }));
    try {
      const data = await checkBackendHealth();
      setApiState({
        status: "online",
        data,
        error: null,
        checkedAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      const responseData = err?.response?.data;
      const isDegraded = err?.response?.status === 503 && responseData;
      setApiState({
        status: isDegraded ? "degraded" : "offline",
        data: isDegraded ? responseData : null,
        error: isDegraded
          ? "FastAPI running, MySQL disconnected."
          : err?.message || "Backend unreachable",
        checkedAt: new Date().toLocaleTimeString(),
      });
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppLayout apiState={apiState} />
      </BrowserRouter>
    </AuthProvider>
  );
}
