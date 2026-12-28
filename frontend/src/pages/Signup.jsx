import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import Button from "../components/Button";
import { InputField, PasswordField } from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!form.email.trim()) {
      next.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!form.password) {
      next.password = "Password is required.";
    } else if (form.password.length < 8) {
      next.password = "Use at least 8 characters for a stronger password.";
    }
    if (!form.confirmPassword) {
      next.confirmPassword = "Please confirm your password.";
    } else if (form.confirmPassword !== form.password) {
      next.confirmPassword = "Passwords do not match.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setSuccess("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await signup({
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        confirm_password: form.confirmPassword,
      });
      setSuccess(
        response?.message || "Account created! Redirecting to sign in..."
      );
      setTimeout(() => navigate("/login", { replace: true }), 900);
    } catch (err) {
      setApiError(
        extractApiError(err, "Unable to create account. Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080D1B] px-4 py-10 sm:px-6">
      <div className="cs-grid pointer-events-none fixed inset-0 opacity-50" />
      <div className="cs-orb-a pointer-events-none fixed -right-24 top-0 h-96 w-96 rounded-full bg-[#A855F7]/22 blur-[110px]" />
      <div className="cs-orb-b pointer-events-none fixed -left-24 bottom-0 h-96 w-96 rounded-full bg-[#00D9FF]/16 blur-[110px]" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="cs-glass relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#9CAAC2]/18 md:grid-cols-12"
      >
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
              Join the Next-Gen{" "}
              <span className="cs-gradient-text">Security Platform</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#9CAAC2]">
              Create a free account to save link analysis history, report cyber
              scams, and track safety quiz mastery.
            </p>
          </div>

          <div className="mt-10 rounded-xl border border-[#00E5A8]/25 bg-[#00E5A8]/8 p-4 text-xs text-[#9CAAC2]">
            <p className="font-bold text-[#00E5A8]">Privacy by Design</p>
            <p className="mt-1 leading-relaxed">
              Every password is hashed with bcrypt (12 rounds). Roles are
              enforced strictly by the backend.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-10 md:col-span-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A855F7]">
              Create Account
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold text-white">
              Register for CYBERSHIELD
            </h1>
            <p className="mt-1 text-sm text-[#9CAAC2]">
              Set up your personal security workspace.
            </p>
          </div>

          {apiError && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs font-medium text-[#FF7E94]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {success && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 px-4 py-3 text-xs font-medium text-[#00E5A8]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <InputField
              id="signup-name"
              label="Full Name"
              type="text"
              icon={User}
              placeholder="Aarav Sharma"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              error={errors.fullName}
            />

            <InputField
              id="signup-email"
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="analyst@example.com"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              error={errors.email}
            />

            <PasswordField
              id="signup-password"
              label="Password"
              icon={Lock}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              error={errors.password}
            />

            <PasswordField
              id="signup-confirm"
              label="Confirm Password"
              icon={Lock}
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={(e) => updateField("confirmPassword", e.target.value)}
              error={errors.confirmPassword}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {submitting ? "Creating Account..." : "Create Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#9CAAC2]">
            Already registered?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#00D9FF] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </main>
  );
}
