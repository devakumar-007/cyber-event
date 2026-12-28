import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, PhoneCall, ShieldAlert, Trash2, Users } from "lucide-react";
import Card from "./Card";
import Button from "./Button";
import {
  deleteAdminAlert,
  extractApiError,
  fetchAdminAuditLogs,
  fetchAdminPhoneReports,
  fetchCommunityPosts,
  fetchScamAlerts,
  moderateCommunityPost,
  updateAdminPhoneStatus,
} from "../services/api";

export default function AdminModerationPanel({ onNotify, onError }) {
  const [sub, setSub] = useState("community");
  const [community, setCommunity] = useState([]);
  const [phones, setPhones] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);

  const loadAll = useCallback(async () => {
    const [cm, ph, al, lg] = await Promise.allSettled([
      fetchCommunityPosts(),
      fetchAdminPhoneReports(),
      fetchScamAlerts(),
      fetchAdminAuditLogs(50),
    ]);
    if (cm.status === "fulfilled") setCommunity(cm.value || []);
    if (ph.status === "fulfilled") setPhones(ph.value || []);
    if (al.status === "fulfilled") setAlerts(al.value || []);
    if (lg.status === "fulfilled") setLogs(lg.value || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "community", label: `Community (${community.length})`, icon: Users },
          { key: "phones", label: `Phone Reports (${phones.length})`, icon: PhoneCall },
          { key: "alerts", label: `Scam Alerts (${alerts.length})`, icon: ShieldAlert },
          { key: "audit", label: `Audit Logs (${logs.length})`, icon: ClipboardList },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSub(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                sub === t.key
                  ? "border-[#00D9FF] bg-[#00D9FF]/15 text-white"
                  : "border-[#9CAAC2]/16 bg-[#141E35] text-[#9CAAC2] hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {sub === "community" && (
        <Card className="divide-y divide-[#9CAAC2]/12 overflow-hidden">
          {community.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#9CAAC2]">No community warnings to moderate.</p>
          ) : (
            community.map((post) => (
              <div key={post.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{post.title}</p>
                  <p className="text-xs text-[#9CAAC2]">
                    {post.category} &middot; Abuse flags: {post.abuse_reports} &middot; Helpful: {post.helpful_votes}
                  </p>
                </div>
                <select
                  value={post.status}
                  onChange={async (e) => {
                    try {
                      await moderateCommunityPost(post.id, e.target.value);
                      onNotify(`Post #${post.id} updated to ${e.target.value}.`);
                      loadAll();
                    } catch (err) {
                      onError(extractApiError(err));
                    }
                  }}
                  className="rounded-lg border border-[#9CAAC2]/20 bg-[#0B1326] px-3 py-1.5 text-xs text-white"
                >
                  <option value="pending">pending</option>
                  <option value="approved">approved</option>
                  <option value="flagged">flagged</option>
                  <option value="removed">removed</option>
                </select>
              </div>
            ))
          )}
        </Card>
      )}

      {sub === "phones" && (
        <Card className="divide-y divide-[#9CAAC2]/12 overflow-hidden">
          {phones.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#9CAAC2]">No phone reports submitted yet.</p>
          ) : (
            phones.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-bold text-[#00D9FF]">{p.phone_number}</p>
                  <p className="text-xs text-[#9CAAC2]">
                    {p.category} &middot; Abuse flags: {p.abuse_flags}
                  </p>
                </div>
                <select
                  value={p.status}
                  onChange={async (e) => {
                    try {
                      await updateAdminPhoneStatus(p.id, e.target.value);
                      onNotify(`Phone report #${p.id} updated to ${e.target.value}.`);
                      loadAll();
                    } catch (err) {
                      onError(extractApiError(err));
                    }
                  }}
                  className="rounded-lg border border-[#9CAAC2]/20 bg-[#0B1326] px-3 py-1.5 text-xs text-white"
                >
                  <option value="unverified">unverified</option>
                  <option value="under_review">under_review</option>
                  <option value="flagged">flagged</option>
                  <option value="dismissed">dismissed</option>
                </select>
              </div>
            ))
          )}
        </Card>
      )}

      {sub === "alerts" && (
        <Card className="divide-y divide-[#9CAAC2]/12 overflow-hidden">
          {alerts.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white">{a.title}</p>
                <p className="text-xs text-[#9CAAC2]">
                  {a.category} &middot; {a.severity.toUpperCase()} &middot; {a.source_name} ({a.published_at})
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  try {
                    await deleteAdminAlert(a.id);
                    onNotify(`Alert #${a.id} deleted.`);
                    loadAll();
                  } catch (err) {
                    onError(extractApiError(err));
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </Card>
      )}

      {sub === "audit" && (
        <Card className="divide-y divide-[#9CAAC2]/12 overflow-hidden">
          {logs.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#9CAAC2]">No administrative audit entries logged yet.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#00D9FF]" />
                  <span className="font-mono font-bold text-white">{l.action}</span>
                  <span className="text-[#9CAAC2]">({l.target_type} #{l.target_id || "-"})</span>
                  {l.details && <span className="text-[#C8D4EA]">&middot; {l.details}</span>}
                </div>
                <span className="text-[#6E7E9B]">{new Date(l.created_at).toLocaleString()}</span>
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
