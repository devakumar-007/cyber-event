import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpenCheck,
  Bot,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  FileSearch2,
  FileWarning,
  LayoutDashboard,
  Link2,
  ListChecks,
  LogOut,
  MailWarning,
  Menu,
  MessageSquareWarning,
  PhoneCall,
  QrCode,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShieldEllipsis,
  User,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_GROUPS = [
  {
    title: "Command Center",
    accent: "text-[#00D9FF]",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Security Tools",
    accent: "text-[#00D9FF]",
    items: [
      { label: "Leakage Scanner", to: "/scanner", icon: FileSearch2 },
      { label: "Link Checker", to: "/link-checker", icon: Link2 },
      { label: "Email Scam Detector", to: "/email-detector", icon: MailWarning },
      { label: "SMS Scam Detector", to: "/sms-detector", icon: MessageSquareWarning },
      { label: "QR Code Scanner", to: "/qr-scanner", icon: QrCode },
      { label: "Phone Number Reports", to: "/phone-reports", icon: PhoneCall },
    ],
  },
  {
    title: "Scam Intelligence",
    accent: "text-[#FFB547]",
    items: [
      { label: "Report Scam", to: "/report-scam", icon: FileWarning },
      { label: "Scam Alert Center", to: "/alerts", icon: ShieldAlert },
      { label: "Community Reports", to: "/community", icon: Users },
    ],
  },
  {
    title: "Learning Center",
    accent: "text-[#A855F7]",
    items: [
      { label: "Cyber Awareness", to: "/awareness", icon: BookOpenCheck },
      { label: "Safety Quiz", to: "/quiz", icon: BrainCircuit },
      { label: "Security Checklist", to: "/checklist", icon: ListChecks },
      { label: "AI Safety Assistant", to: "/assistant", icon: Bot },
    ],
  },
];

export default function Navbar({
  apiState,
  collapsed = false,
  onToggleCollapse,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const { isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const accountItems = [
    { label: "Profile", to: "/profile", icon: User },
    { label: "Settings", to: "/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/login", { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = quickSearch.trim().toLowerCase();
    if (!q) return;
    if (q.includes("email")) navigate("/email-detector");
    else if (q.includes("sms") || q.includes("text")) navigate("/sms-detector");
    else if (q.includes("qr")) navigate("/qr-scanner");
    else if (q.includes("phone") || q.includes("call")) navigate("/phone-reports");
    else if (q.includes("alert")) navigate("/alerts");
    else if (q.includes("community")) navigate("/community");
    else if (q.includes("check") && q.includes("list")) navigate("/checklist");
    else if (q.includes("ai") || q.includes("chat") || q.includes("assistant")) navigate("/assistant");
    else if (q.includes("setting")) navigate("/settings");
    else if (q.includes("scan") || q.includes("leak")) navigate("/scanner");
    else if (q.includes("link") || q.includes("url")) navigate("/link-checker");
    else if (q.includes("report") || q.includes("scam")) navigate("/report-scam");
    else if (q.includes("quiz")) navigate("/quiz");
    else if (q.includes("admin") && isAdmin) navigate("/admin");
    else navigate("/awareness");
    setQuickSearch("");
  };

  const initials = (user?.full_name || "CS")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isOnline = apiState?.status === "online";
  const isDegraded = apiState?.status === "degraded";

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition duration-200 ${
      isActive
        ? "bg-gradient-to-r from-[#635BFF]/28 to-[#00D9FF]/12 text-white border border-[#635BFF]/45 shadow-[0_0_20px_-8px_rgba(99,91,255,0.65)]"
        : "border border-transparent text-[#9CAAC2] hover:bg-white/6 hover:text-white"
    }`;

  const renderGroup = (title, items, iconAccent, isCompact) => (
    <div key={title}>
      {!isCompact && (
        <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#6E7E9B]">
          {title}
        </p>
      )}
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={isCompact ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={linkClass}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? iconAccent : "text-[#7B8BA8] group-hover:text-[#00D9FF]"
                    }`}
                  />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </div>
  );

  const renderSidebar = (isCompact) => (
    <div className="flex h-full flex-col bg-[#0D1528]/95 backdrop-blur-xl">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#9CAAC2]/12 px-4">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#00D9FF]/35 bg-[#141E35] text-[#00D9FF] shadow-[0_0_16px_-4px_rgba(0,217,255,0.5)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          {!isCompact && (
            <div className="leading-none">
              <span className="block text-sm font-black tracking-[0.14em] text-white">
                CYBER<span className="text-[#00D9FF]">SHIELD</span>
              </span>
              <span className="mt-0.5 block text-[9px] uppercase tracking-[0.2em] text-[#9CAAC2]">
                Command Center
              </span>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1 text-[#9CAAC2] hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {NAV_GROUPS.map((g) => renderGroup(g.title, g.items, g.accent, isCompact))}
        {renderGroup("Account", accountItems, "text-[#A855F7]", isCompact)}
        {isAdmin &&
          renderGroup(
            "Administration",
            [{ label: "Admin Dashboard", to: "/admin", icon: ShieldEllipsis }],
            "text-[#FF5470]",
            isCompact
          )}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-[#9CAAC2]/12 p-3">
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden w-full items-center justify-center gap-2 rounded-xl border border-[#9CAAC2]/14 bg-white/5 py-2 text-xs font-medium text-[#9CAAC2] transition hover:border-[#00D9FF]/35 hover:text-white lg:flex cursor-pointer"
          >
            {isCompact ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={isCompact ? "Logout" : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FF5470]/35 bg-[#FF5470]/10 px-3 py-2 text-xs font-semibold text-[#FF7E94] transition hover:bg-[#FF5470]/20 hover:text-white cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCompact && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-[#9CAAC2]/12 transition-all duration-300 lg:block ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#040814]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-[#9CAAC2]/14 shadow-2xl">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      <header
        className={`sticky top-0 z-20 border-b border-[#9CAAC2]/12 bg-[#080D1B]/80 backdrop-blur-xl transition-all duration-300 ${
          collapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#9CAAC2]/20 bg-[#141E35] text-[#EAF0FF] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative hidden max-w-md flex-1 sm:block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7E9B]" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Jump to email detector, SMS, QR, alerts, AI assistant..."
                className="w-full rounded-xl border border-[#9CAAC2]/16 bg-[#111A30]/80 py-2 pl-10 pr-4 text-xs text-[#EAF0FF] placeholder-[#6E7E9B] focus:border-[#00D9FF]/60 focus:outline-none focus:ring-2 focus:ring-[#00D9FF]/15"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold md:inline-flex ${
                isOnline
                  ? "border-[#00E5A8]/35 bg-[#00E5A8]/10 text-[#00E5A8]"
                  : isDegraded
                    ? "border-[#FFB547]/35 bg-[#FFB547]/10 text-[#FFB547]"
                    : "border-[#9CAAC2]/20 bg-white/5 text-[#9CAAC2]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOnline ? "bg-[#00E5A8] shadow-[0_0_8px_#00E5A8]" : isDegraded ? "bg-[#FFB547]" : "bg-[#9CAAC2]"
                }`}
              />
              {isOnline ? "API Online" : isDegraded ? "DB Offline" : "Offline"}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Quick alerts"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#9CAAC2]/18 bg-[#141E35] text-[#9CAAC2] transition hover:border-[#00D9FF]/50 hover:text-[#00D9FF] cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF5470]" />
              </button>

              {notifOpen && (
                <div className="cs-glass absolute right-0 mt-2 w-72 rounded-2xl border border-[#9CAAC2]/22 p-4 shadow-2xl">
                  <div className="mb-3 flex items-center justify-between border-b border-[#9CAAC2]/14 pb-2">
                    <span className="text-xs font-bold text-white">Safety Center</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-[#00D9FF] hover:underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs text-[#C8D4EA]">
                    <Link
                      to="/alerts"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg bg-white/5 p-2.5 hover:bg-white/10"
                    >
                      View official advisories in the <strong className="text-[#00D9FF]">Scam Alert Center</strong>
                    </Link>
                    <Link
                      to="/checklist"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg bg-white/5 p-2.5 hover:bg-white/10"
                    >
                      Harden accounts via your <strong className="text-[#A855F7]">Security Checklist</strong>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/profile"
              className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 transition ${
                pathname === "/profile"
                  ? "border-[#00D9FF]/50 bg-[#00D9FF]/10"
                  : "border-[#9CAAC2]/18 bg-[#141E35] hover:border-[#635BFF]/60"
              }`}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#635BFF] to-[#00D9FF] text-[11px] font-bold text-white">
                {initials}
              </div>
              <div className="hidden text-left leading-tight sm:block">
                <p className="max-w-[110px] truncate text-xs font-semibold text-white">
                  {user?.full_name || "Member"}
                </p>
                <p className="text-[10px] capitalize text-[#9CAAC2]">{user?.role || "user"}</p>
              </div>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
