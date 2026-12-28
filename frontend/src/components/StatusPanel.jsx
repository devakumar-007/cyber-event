import { AlertCircle, CheckCircle2, RefreshCw, Server } from "lucide-react";
import { apiBaseUrl } from "../services/api";
import Card from "./Card";
import Button from "./Button";

export default function StatusPanel({ apiState, onRefresh }) {
  const { status, data, error, checkedAt } = apiState;
  const isOnline = status === "online";
  const isDegraded = status === "degraded";
  const isLoading = status === "loading";

  return (
    <section id="system-status" className="scroll-mt-24 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e5e2db] bg-[#faf9f6] text-[#141413]">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#141413]">
                  System Health Check
                </h2>
                <p className="mt-0.5 text-xs text-[#66635c]">
                  Live Axios probe to{" "}
                  <code className="rounded bg-[#f5f4f0] px-1.5 py-0.5 font-mono text-[11px] text-[#1d4ed8]">
                    GET {apiBaseUrl}/health
                  </code>
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              loading={isLoading}
              onClick={onRefresh}
            >
              {!isLoading && <RefreshCw className="h-3.5 w-3.5" />}
              {isLoading ? "Checking..." : "Re-check API"}
            </Button>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#efede7] bg-[#faf9f6] p-5">
              <div className="flex items-center gap-2.5">
                {isOnline ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : isLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin text-amber-600" />
                ) : (
                  <AlertCircle
                    className={`h-5 w-5 ${
                      isDegraded ? "text-amber-600" : "text-rose-600"
                    }`}
                  />
                )}
                <span className="text-sm font-semibold text-[#141413]">
                  {isOnline
                    ? "API and MySQL database are healthy"
                    : isDegraded
                      ? "FastAPI is running — MySQL disconnected"
                      : isLoading
                        ? "Contacting FastAPI server..."
                        : "Unable to reach FastAPI server"}
                </span>
              </div>

              <dl className="mt-4 space-y-2 text-xs text-[#66635c]">
                <div className="flex justify-between gap-2">
                  <dt>Status</dt>
                  <dd
                    className={`font-bold uppercase ${
                      isOnline
                        ? "text-emerald-700"
                        : isLoading || isDegraded
                          ? "text-amber-700"
                          : "text-rose-700"
                    }`}
                  >
                    {status}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Base URL</dt>
                  <dd className="font-mono text-[#141413]">{apiBaseUrl}</dd>
                </div>
                {checkedAt && (
                  <div className="flex justify-between gap-2">
                    <dt>Last Checked</dt>
                    <dd className="text-[#141413]">{checkedAt}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#2b2a26] bg-[#141413] p-5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-amber-400">
                Response Payload
              </p>
              <pre className="overflow-x-auto text-xs leading-relaxed text-stone-200">
                {(isOnline || isDegraded) && data
                  ? JSON.stringify(data, null, 2)
                  : isLoading
                    ? '{\n  "status": "checking..."\n}'
                    : JSON.stringify(
                        {
                          error: error || "Connection refused",
                          hint: "Ensure FastAPI is running on port 8000",
                        },
                        null,
                        2
                      )}
              </pre>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
