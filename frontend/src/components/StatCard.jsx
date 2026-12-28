import Card from "./Card";

const ACCENT_MAP = {
  cyan: "border-[#00D9FF]/35 bg-[#00D9FF]/12 text-[#00D9FF]",
  blue: "border-[#635BFF]/40 bg-[#635BFF]/15 text-[#9B95FF]",
  purple: "border-[#A855F7]/40 bg-[#A855F7]/15 text-[#D8B4FE]",
  emerald: "border-[#00E5A8]/35 bg-[#00E5A8]/12 text-[#00E5A8]",
  amber: "border-[#FFB547]/35 bg-[#FFB547]/12 text-[#FFB547]",
  danger: "border-[#FF5470]/35 bg-[#FF5470]/12 text-[#FF6B85]",
  indigo: "border-[#635BFF]/40 bg-[#635BFF]/15 text-[#A5A0FF]",
};

export default function StatCard({
  icon: Icon,
  label,
  value,
  change,
  accent = "cyan",
}) {
  return (
    <Card hover className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#9CAAC2]">
            {label}
          </p>
          <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#EAF0FF]">
            {value}
          </p>
          {change && (
            <p className="mt-1.5 text-xs text-[#7D8EAE]">{change}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              ACCENT_MAP[accent] || ACCENT_MAP.cyan
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
