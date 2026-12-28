import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080D1B] px-4">
        <div className="cs-glass flex items-center gap-3 rounded-2xl px-6 py-4 text-sm font-medium text-[#EAF0FF]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00D9FF]" />
          <span>Initializing CYBERSHIELD session...</span>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
