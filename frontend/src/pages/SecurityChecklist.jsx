import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, ListChecks, ShieldCheck } from "lucide-react";
import Card from "../components/Card";
import { SkeletonCard } from "../components/Skeleton";
import { fetchSecurityChecklist, updateChecklistItem } from "../services/api";

export default function SecurityChecklist() {
  const [data, setData] = useState({ items: [], completed_count: 0, total_count: 0, completion_percent: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchSecurityChecklist());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleItem = async (item) => {
    const nextCompleted = !item.completed;
    setData((prev) => {
      const items = prev.items.map((x) => (x.key === item.key ? { ...x, completed: nextCompleted } : x));
      const done = items.filter((x) => x.completed).length;
      return {
        items,
        completed_count: done,
        total_count: items.length,
        completion_percent: items.length ? Math.round((done / items.length) * 100) : 0,
      };
    });
    try {
      await updateChecklistItem(item.key, nextCompleted);
    } catch {
      load();
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00E5A8]">
          Account Hardening
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">Security Checklist</h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Track essential hygiene steps for passwords, MFA, devices, payments, and
          privacy. We never ask for your actual passwords or OTPs.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#00E5A8]/40 bg-[#00E5A8]/12 text-[#00E5A8]">
              {data.completion_percent === 100 ? <ShieldCheck className="h-6 w-6" /> : <ListChecks className="h-6 w-6" />}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#9CAAC2]">Completion Progress</p>
              <p className="text-2xl font-black text-white">
                {data.completed_count} / {data.total_count} Tasks ({data.completion_percent}%)
              </p>
            </div>
          </div>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#080D1B]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#635BFF] via-[#00D9FF] to-[#00E5A8] transition-all duration-500"
            style={{ width: `${data.completion_percent}%` }}
          />
        </div>
      </Card>

      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleItem(item)}
              className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition cursor-pointer ${
                item.completed
                  ? "border-[#00E5A8]/40 bg-[#00E5A8]/8"
                  : "border-[#9CAAC2]/16 bg-[#141E35]/85 hover:border-[#635BFF]/55"
              }`}
            >
              {item.completed ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#00E5A8]" />
              ) : (
                <Circle className="mt-0.5 h-6 w-6 shrink-0 text-[#6E7E9B]" />
              )}
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-bold ${item.completed ? "text-[#00E5A8] line-through" : "text-white"}`}>
                    {item.title}
                  </span>
                  <span className="rounded-full border border-[#635BFF]/35 bg-[#635BFF]/12 px-2 py-0.5 text-[10px] font-semibold text-[#A5A0FF]">
                    {item.category}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#9CAAC2]">{item.tip}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </motion.main>
  );
}
