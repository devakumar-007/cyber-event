import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Button from "../components/Button";
import Modal from "../components/Modal";
import { InputField, PasswordField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.email.trim()) {
      next.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!form.password) next.password = "Password is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage("");
    setApiError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const loggedIn = await login(form.email.trim(), form.password);
      setStatusMessage("Access granted. Launching command center...");
      const target = loggedIn.role === "admin" ? "/admin" : "/dashboard";
      setTimeout(() => navigate(target, { replace: true }), 420);
    } catch (err) {
      setApiError(extractApiError(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    setResetError("");
    if (
      !resetEmail.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())
    ) {
      setResetError("Please enter a valid registered email address.");
      return;
    }
    setResetSent(true);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080D1B] px-4 py-10 sm:px-6">
      <div className="cs-grid pointer-events-none fixed inset-0 opacity-50" />
      <div className="cs-orb-a pointer-events-none fixed -left-24 top-0 h-96 w-96 rounded-full bg-[#635BFF]/24 blur-[110px]" />
      <div className="cs-orb-b pointer-events-none fixed -right-24 bottom-0 h-96 w-96 rounded-full bg-[#00D9FF]/18 blur-[110px]" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="cs-glass relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#9CAAC2]/18 md:grid-cols-12"
      >
        {/* Left Cyber Showcase */}
        <div className="flex flex-col justify-between border-b border-[#9CAAC2]/12 bg-gradient-to-br from-[#141E35] via-[#111A30] to-[#0B1124] p-8 sm:p-10 md:col-span-5 md:border-b-0 md:border-r">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D9FF]/40 bg-[#080D1B] text-[#00D9FF] shadow-[0_0_20px_-4px_rgba(0,217,255,0.5)]">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="text-lg font-black tracking-[0.14em] text-white">
                CYBER<span className="text-[#00D9FF]">SHIELD</span>
              </span>
            </Link>

            <h2 className="mt-10 text-2xl font-extrabold leading-snug text-white">
              Your Data. Your Privacy.{" "}
              <span className="cs-gradient-text">Our Priority.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#9CAAC2]">
              Authenticate to access the forensics leakage scanner, threat link
              inspector, and cloud security telemetry dashboard.
            </p>
          </div>

          <div className="mt-10 space-y-3 border-t border-[#9CAAC2]/12 pt-6 text-xs text-[#9CAAC2]">
            <p className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-[#00D9FF]" />
              bcrypt hashed credentials &amp; signed JWT
            </p>
            <p className="flex items-center gap-2.5">
              <Fingerprint className="h-4 w-4 text-[#A855F7]" />
              Role-based access control (user / admin)
            </p>
            <p className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#00E5A8]" />
              Zero external file uploads on local scans
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-8 sm:p-10 md:col-span-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
              Secure Access
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold text-white">
              Sign in to Command Center
            </h1>
            <p className="mt-1 text-sm text-[#9CAAC2]">
              Enter your account credentials to continue.
            </p>
          </div>

          {apiError && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs font-medium text-[#FF7E94]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {statusMessage && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs font-medium text-[#00E5A8]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <InputField
              id="login-email"
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="analyst@example.com"
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: "" });
              }}
              error={errors.email}
            />

            <PasswordField
              id="login-password"
              label="Password"
              icon={Lock}
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => {
                setForm({ ...form, password: e.target.value });
                if (errors.password) setErrors({ ...errors, password: "" });
              }}
              error={errors.password}
            />

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#9CAAC2] cursor-pointer">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded accent-[#635BFF]"
                />
                Remember session
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(form.email);
                  setResetError("");
                  setResetSent(false);
                  setForgotOpen(true);
                }}
                className="font-semibold text-[#00D9FF] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {submitting ? "Authenticating..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#9CAAC2]">
            Need an account?{" "}
            <Link
              to="/signup"
              className="font-semibold text-[#00D9FF] hover:underline"
            >
              Create Account
            </Link>
          </p>
        </div>
      </motion.div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Your Password"
        subtitle="Password reset email delivery is planned for a future update."
      >
        {resetSent ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[#00E5A8]/35 bg-[#00E5A8]/10 p-4 text-sm text-[#00E5A8]">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                Reset instructions preview queued for{" "}
                <strong className="text-white">{resetEmail}</strong>.
              </p>
            </div>
            <Button
              variant="primary"
              className="w-full"
              onClick={() => setForgotOpen(false)}
            >
              Back to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
            <InputField
              id="reset-email"
              label="Registered Email"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={resetEmail}
              onChange={(e) => {
                setResetEmail(e.target.value);
                setResetError("");
              }}
              error={resetError}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Send Reset Link
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </main>
  );
}
