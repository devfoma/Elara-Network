"use client";

import { useState, useEffect } from "react";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

interface AnalyticsData {
  contributions: {
    total: number;
    validated: number;
    rejected: number;
    pending: number;
    validationRate: number;
  };
  validations: { total: number };
  agent: {
    totalReviews: number;
    approved: number;
    rejected: number;
    totalPaidUsdc: number;
    pendingPayments: number;
  };
  topContributors: {
    fid: number;
    username: string;
    displayName: string;
    pfpUrl: string;
    score: number;
    totalContributions: number;
    validatedContributions: number;
  }[];
  recentContribs: {
    id: string;
    title: string;
    status: string;
    username: string;
    submittedAt: string;
  }[];
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function StatCell({ value, label, accent }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="flex-1 py-4 text-center border-r-2 border-black last:border-r-0">
      <p className={`text-2xl font-black leading-none`} style={{ color: accent ? PINK : "black" }}>
        {value}
      </p>
      <p className="text-[8px] font-black tracking-widest text-black/40 uppercase mt-0.5">{label}</p>
    </div>
  );
}

export function AdminAnalyticsModal({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/agent/analytics")
      .then((r) => r.json())
      .then((d: AnalyticsData & { error?: string }) => {
        if (d.error) { setError(d.error); return; }
        setData(d);
      })
      .catch(() => setError("Failed to load analytics"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ fontFamily: FONT }}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Sheet */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col bg-white border-t-4 border-black"
           style={{ maxHeight: "92dvh", boxShadow: "0 -6px 0 black" }}>

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b-4 border-black bg-black">
          <div>
            <p className="text-[9px] font-black tracking-[0.2em] text-white/40 uppercase mb-0.5">ADMIN ONLY</p>
            <h2 className="text-lg font-black text-white uppercase leading-none">
              NETWORK <span style={{ color: PINK }}>ANALYTICS</span>
            </h2>
          </div>
          <button onClick={onClose}
                  className="w-9 h-9 border-2 border-white/30 flex items-center justify-center font-black text-white text-lg active:translate-y-0.5 transition-none">
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pb-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
            </div>
          ) : error ? (
            <div className="m-4 border-2 p-4" style={{ borderColor: PINK, background: "#fff0f0" }}>
              <p className="text-sm font-black uppercase" style={{ color: PINK }}>{error}</p>
            </div>
          ) : data ? (
            <>
              {/* ── CONTRIBUTIONS ── */}
              <div className="border-b-4 border-black">
                <div className="px-4 py-2 border-b-2 border-black bg-black">
                  <p className="text-[9px] font-black tracking-widest text-white/50 uppercase">CONTRIBUTIONS</p>
                </div>
                <div className="flex border-b-2 border-black">
                  <StatCell value={data.contributions.total} label="TOTAL" />
                  <StatCell value={data.contributions.validated} label="VALIDATED" accent />
                  <StatCell value={data.contributions.pending} label="PENDING" />
                  <StatCell value={data.contributions.rejected} label="REJECTED" />
                </div>
                <div className="px-4 py-3">
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-black/40">VALIDATION RATE</span>
                    <span className="text-[9px] font-black" style={{ color: PINK }}>
                      {data.contributions.validationRate}%
                    </span>
                  </div>
                  <div className="h-3 border-2 border-black bg-white overflow-hidden">
                    <div className="h-full transition-all" style={{ width: `${data.contributions.validationRate}%`, background: PINK }} />
                  </div>
                  <p className="text-[9px] font-bold text-black/40 mt-1.5 uppercase">
                    {data.validations.total} TOTAL PEER VALIDATIONS CAST
                  </p>
                </div>
              </div>

              {/* ── AGENT ── */}
              <div className="border-b-4 border-black">
                <div className="px-4 py-2 border-b-2 border-black bg-black">
                  <p className="text-[9px] font-black tracking-widest text-white/50 uppercase">AGENT PIPELINE</p>
                </div>
                <div className="flex border-b-2 border-black">
                  <StatCell value={data.agent.totalReviews} label="REVIEWS" />
                  <StatCell value={data.agent.approved} label="APPROVED" accent />
                  <StatCell value={`$${data.agent.totalPaidUsdc.toFixed(0)}`} label="PAID OUT" accent />
                </div>
                {data.agent.pendingPayments > 0 && (
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b-2 border-black"
                       style={{ background: "#fff8e6" }}>
                    <span>⚠️</span>
                    <p className="text-[10px] font-black text-black uppercase">
                      {data.agent.pendingPayments} PAYMENT{data.agent.pendingPayments !== 1 ? "S" : ""} PENDING — CHECK WALLET BALANCE
                    </p>
                  </div>
                )}
              </div>

              {/* ── TOP CONTRIBUTORS ── */}
              <div className="border-b-4 border-black">
                <div className="px-4 py-2 border-b-2 border-black bg-black">
                  <p className="text-[9px] font-black tracking-widest text-white/50 uppercase">TOP CONTRIBUTORS</p>
                </div>
                {data.topContributors.length === 0 ? (
                  <p className="text-xs font-black text-black/30 uppercase text-center py-8">NO DATA YET</p>
                ) : (
                  data.topContributors.map((c, i) => (
                    <div key={c.fid}
                         className="flex items-center gap-3 px-4 py-3 border-b-2 border-black last:border-b-0"
                         style={{ background: i === 0 ? "#fafafa" : "white" }}>
                      <span className="w-5 text-sm font-black text-black/40 shrink-0">#{i + 1}</span>
                      <img
                        src={c.pfpUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.username}`}
                        alt={c.displayName}
                        className="w-9 h-9 border-2 border-black object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-black uppercase truncate">{c.displayName}</p>
                        <p className="text-[9px] font-bold text-black/40">
                          {c.totalContributions} CONTRIBS · {c.validatedContributions} VALIDATED
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-lg font-black text-black">{c.score}</p>
                        <p className="text-[8px] font-black text-black/30 uppercase tracking-widest">REP</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* ── RECENT ACTIVITY ── */}
              <div>
                <div className="px-4 py-2 border-b-2 border-black bg-black">
                  <p className="text-[9px] font-black tracking-widest text-white/50 uppercase">RECENT SUBMISSIONS</p>
                </div>
                {data.recentContribs.length === 0 ? (
                  <p className="text-xs font-black text-black/30 uppercase text-center py-8">NO DATA YET</p>
                ) : (
                  data.recentContribs.map((c) => {
                    const statusStyle = {
                      validated: { bg: "black", color: "white", label: "VALIDATED" },
                      rejected:  { bg: PINK,    color: "white", label: "REJECTED" },
                      pending:   { bg: "white",  color: "black", label: "PENDING" },
                    }[c.status as "validated" | "rejected" | "pending"] ?? { bg: "white", color: "black", label: c.status.toUpperCase() };
                    return (
                      <div key={c.id} className="flex items-center gap-3 px-4 py-3 border-b-2 border-black last:border-b-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-black truncate uppercase">{c.title}</p>
                          <p className="text-[9px] font-bold text-black/40">@{c.username} · {timeAgo(c.submittedAt)}</p>
                        </div>
                        <span className="text-[8px] font-black border-2 border-black px-2 py-0.5 shrink-0 uppercase tracking-wider"
                              style={{ background: statusStyle.bg, color: statusStyle.color }}>
                          {statusStyle.label}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
