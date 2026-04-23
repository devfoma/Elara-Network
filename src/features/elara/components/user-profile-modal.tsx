"use client";

import { useState, useEffect } from "react";
import { ContributionCard } from "@/features/elara/components/contribution-card";
import { WalletSection } from "@/features/elara/components/wallet-section";
import { useUser } from "@/neynar-web-sdk/neynar";
import { getMyContributions, getMyReputation } from "@/db/actions/contribution-actions";
import type { Contribution } from "@/features/elara/types";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

export interface UserProfileModalProps {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
  onClose: () => void;
}

export function UserProfileModal({ fid, username, displayName, pfpUrl, onClose }: UserProfileModalProps) {
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [repScore, setRepScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const { data: fullUser } = useUser(fid);

  useEffect(() => {
    async function load() {
      try {
        const [contribs, rep] = await Promise.all([
          getMyContributions(fid),
          getMyReputation(fid),
        ]);
        setContributions(
          contribs.map((r) => ({
            id: r.id, type: r.type, url: r.url, title: r.title,
            description: r.description ?? undefined,
            repositoryName: r.repositoryName, repositoryUrl: r.repositoryUrl,
            status: r.status, submittedByFid: r.submittedByFid,
            submittedByUsername: r.submittedByUsername, submittedByPfp: r.submittedByPfp,
            submittedAt: r.submittedAt.toISOString(), tags: r.tags,
            peerApprovals: r.peerApprovals, peerRejections: r.peerRejections,
            score: r.score ?? undefined,
          }))
        );
        setRepScore(rep?.score ?? 0);
      } catch { /* defaults */ }
      finally { setLoading(false); }
    }
    load();
  }, [fid]);

  const validated = contributions.filter((c) => c.status === "validated").length;
  const pct = contributions.length > 0 ? Math.round((validated / contributions.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ fontFamily: FONT }}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Sheet — slides up from bottom */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col bg-white border-t-4 border-black"
           style={{ maxHeight: "92dvh", boxShadow: "0 -6px 0 black" }}>

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b-4 border-black bg-black">
          <p className="text-[9px] font-black tracking-[0.2em] text-white/50 uppercase">DEVELOPER PROFILE</p>
          <button
            onClick={onClose}
            className="w-9 h-9 border-2 border-white/30 flex items-center justify-center font-black text-white text-lg active:translate-y-0.5 transition-none"
            style={{ background: "black" }}
          >
            ✕
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">

          {/* Profile hero */}
          <div className="px-4 pt-5 pb-5 border-b-4 border-black">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={pfpUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`}
                  alt={displayName}
                  className="w-20 h-20 border-4 border-black object-cover"
                  style={{ boxShadow: `4px 4px 0 ${PINK}` }}
                />
                <div
                  className="absolute -bottom-1 -right-1 w-7 h-7 border-2 border-black flex items-center justify-center text-white text-sm font-black"
                  style={{ background: PINK }}
                >
                  ✓
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-black text-black uppercase leading-tight truncate">{displayName}</h2>
                <p className="text-xs font-bold text-black/50 mb-3">@{username}</p>
                <div
                  className="inline-flex items-center gap-1.5 border-2 border-black px-3 py-1.5"
                  style={{ background: PINK }}
                >
                  <span className="text-xs font-black text-white uppercase tracking-wider">{repScore} REP</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats strip */}
          <div className="flex border-b-4 border-black">
            {[
              { value: repScore, label: "REP SCORE" },
              { value: contributions.length, label: "CONTRIBS" },
              { value: validated, label: "VALIDATED" },
            ].map((s, i) => (
              <div key={s.label} className={`flex-1 py-4 text-center ${i < 2 ? "border-r-2 border-black" : ""}`}>
                {loading ? (
                  <div className="h-7 w-10 mx-auto bg-black/10 animate-pulse mb-1" />
                ) : (
                  <p className="text-2xl font-black text-black">{s.value}</p>
                )}
                <p className="text-[8px] font-black tracking-widest text-black/40 uppercase">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Validation rate */}
          {!loading && contributions.length > 0 && (
            <div className="px-4 py-3 border-b-4 border-black">
              <div className="flex justify-between mb-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-black/40">VALIDATION RATE</span>
                <span className="text-[9px] font-black" style={{ color: PINK }}>{pct}%</span>
              </div>
              <div className="h-2 border-2 border-black bg-white overflow-hidden">
                <div className="h-full" style={{ width: `${pct}%`, background: PINK }} />
              </div>
            </div>
          )}

          {/* Wallet */}
          <WalletSection fid={fid} fullUser={fullUser ?? null} />

          {/* Contributions */}
          <div className="px-4 pt-4 pb-10">
            <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-3">
              RECENT CONTRIBUTIONS
            </p>
            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="border-2 border-black/20 p-4 animate-pulse">
                    <div className="flex gap-2 mb-3">
                      <div className="w-8 h-8 border border-black/20 bg-black/5 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-black/10 w-1/3" />
                        <div className="h-2.5 bg-black/5 w-1/2" />
                      </div>
                    </div>
                    <div className="h-12 bg-black/5" />
                  </div>
                ))}
              </div>
            ) : contributions.length === 0 ? (
              <div className="text-center py-10 border-2 border-black border-dashed">
                <p className="text-sm font-black text-black uppercase">NO CONTRIBUTIONS YET</p>
                <p className="text-xs font-bold text-black/40 mt-1">Nothing submitted yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {contributions.slice(0, 5).map((c) => (
                  <ContributionCard key={c.id} contribution={c} />
                ))}
                {contributions.length > 5 && (
                  <p className="text-center text-[9px] tracking-[0.2em] text-black/30 uppercase py-2 font-black border-t-2 border-black">
                    +{contributions.length - 5} MORE CONTRIBUTIONS
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
