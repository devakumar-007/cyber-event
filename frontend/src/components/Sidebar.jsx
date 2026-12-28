import { X } from "lucide-react";

export default function Sidebar({
  title = "Admin Menu",
  items = [],
  activeKey,
  onSelect,
  mobileOpen = false,
  onCloseMobile,
  footerAction = null,
}) {
  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#9CAAC2]/12 px-4 py-3.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
          {title}
        </span>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-[#9CAAC2] hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-2.5" aria-label="Section navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelect(item.key);
                if (onCloseMobile) onCloseMobile();
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                isActive
                  ? "border border-[#635BFF]/45 bg-gradient-to-r from-[#635BFF]/28 to-[#00D9FF]/12 text-white"
                  : "border border-transparent text-[#9CAAC2] hover:bg-white/6 hover:text-white"
              }`}
            >
              {Icon && (
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-[#00D9FF]" : "text-[#6E7E9B]"
                  }`}
                />
              )}
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge !== undefined && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-[#00D9FF]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {footerAction && (
        <div className="border-t border-[#9CAAC2]/12 p-2.5">{footerAction}</div>
      )}
    </div>
  );

  return (
    <>
      <aside className="cs-glass hidden w-60 shrink-0 self-start rounded-2xl lg:block">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#040814]/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="cs-glass relative z-10 w-64 max-w-[82vw] border-r border-[#9CAAC2]/14 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
