import Card from "./Card";

export default function FeatureCard({
  id,
  icon: Icon,
  title,
  description,
  badge,
  footer,
}) {
  return (
    <Card hover id={id} className="group flex h-full flex-col scroll-mt-24 p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e5e2db] bg-[#faf9f6] text-[#141413] transition group-hover:border-amber-300 group-hover:bg-amber-50 group-hover:text-amber-700">
          <Icon className="h-5 w-5" />
        </div>
        {badge && (
          <span className="rounded-full border border-[#e5e2db] bg-[#f5f4f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#57544d]">
            {badge}
          </span>
        )}
      </div>

      <h3 className="text-base font-bold text-[#141413]">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#66635c]">
        {description}
      </p>

      {footer && (
        <div className="mt-5 border-t border-[#efede7] pt-3.5">{footer}</div>
      )}
    </Card>
  );
}
