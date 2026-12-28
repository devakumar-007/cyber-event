import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary: "cs-btn-primary border border-white/10",
  accent:
    "bg-[#00D9FF]/15 text-[#00D9FF] border border-[#00D9FF]/40 hover:bg-[#00D9FF]/25 hover:text-white hover:shadow-[0_0_20px_-4px_rgba(0,217,255,0.5)]",
  secondary:
    "bg-[#635BFF]/15 text-[#EAF0FF] border border-[#635BFF]/45 hover:bg-[#635BFF]/28 hover:border-[#A855F7]/70 hover:shadow-[0_0_18px_-4px_rgba(168,85,247,0.45)]",
  outline:
    "bg-[#111A30]/75 text-[#EAF0FF] border border-[#9CAAC2]/20 hover:border-[#00D9FF]/45 hover:text-[#00D9FF]",
  danger:
    "bg-[#FF5470]/12 text-[#FF7E94] border border-[#FF5470]/40 hover:bg-[#FF5470]/22 hover:text-white",
  ghost:
    "bg-transparent text-[#9CAAC2] border border-transparent hover:bg-white/6 hover:text-[#EAF0FF]",
};

const SIZE_CLASSES = {
  sm: "px-3.5 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3 text-sm sm:text-[15px] rounded-xl gap-2.5",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold tracking-wide transition duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#00D9FF]/40 disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
