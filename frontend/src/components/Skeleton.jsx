export function SkeletonCard({ className = "" }) {
  return (
    <div
      className={`cs-glass rounded-2xl p-6 ${className}`}
      aria-hidden="true"
    >
      <div className="cs-skeleton h-3 w-24 rounded-full" />
      <div className="cs-skeleton mt-4 h-8 w-20 rounded-lg" />
      <div className="cs-skeleton mt-3 h-2.5 w-36 rounded-full" />
    </div>
  );
}

export function SkeletonRows({ count = 4 }) {
  return (
    <div className="space-y-3 p-6" aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="cs-skeleton h-10 w-full rounded-xl" />
      ))}
    </div>
  );
}
