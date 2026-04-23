"use client";

import { useState, useEffect } from "react";
import { ContributionCard } from "@/features/elara/components/contribution-card";
import { NetworkPulsePage } from "@/features/elara/components/network-pulse-page";
import { HowItWorksPage } from "@/features/elara/components/how-it-works-page";
import { LeaderboardModal } from "@/features/elara/components/leaderboard-modal";
import { UserProfileModal } from "@/features/elara/components/user-profile-modal";
import { getFeed } from "@/db/actions/contribution-actions";
import type { Contribution } from "@/features/elara/types";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

export function PulseFeedTab() {
  const [items, setItems] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPulse, setShowPulse] = useState(false);
  const [showDocs, setShowDocs] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [viewingUser, setViewingUser] = useState<{ fid: number; username: string; displayName: string; pfpUrl: string } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getFeed(20);
        setItems(data.map((r) => ({
          id: r.id, type: r.type, url: r.url, title: r.title,
          description: r.description ?? undefined, repositoryName: r.repositoryName,
          repositoryUrl: r.repositoryUrl, status: r.status, submittedByFid: r.submittedByFid,
          submittedByUsername: r.submittedByUsername, submittedByPfp: r.submittedByPfp,
          submittedAt: r.submittedAt.toISOString(), tags: r.tags,
          peerApprovals: r.peerApprovals, peerRejections: r.peerRejections, score: r.score ?? undefined,
        })));
      } catch { /* empty feed */ }
      finally { setLoading(false); }
    }
    load();
  }, []);

  return (
    <>
      <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>

        {/* ── PAGE HEADER ── */}
        <div className="border-b-4 border-black px-4 pt-5 pb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-1">
              CURATED UPDATES
            </p>
            <h1 className="text-2xl font-black text-black uppercase leading-none">
              LATEST <span style={{ color: PINK }}>PULSE</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {/* Leaderboard button */}
            <button
              onClick={() => setShowLeaderboard(true)}
              className="border-2 border-black px-3 py-2 text-[9px] font-black uppercase tracking-wider active:translate-y-0.5 transition-none"
              style={{ background: "black", color: "white", boxShadow: `2px 2px 0 ${PINK}`, fontFamily: FONT }}
            >
              🏆 BOARD
            </button>
            {/* How It Works button */}
            <button
              onClick={() => setShowDocs(true)}
              className="border-2 border-black px-3 py-2 text-[9px] font-black uppercase tracking-wider active:translate-y-0.5 transition-none"
              style={{ boxShadow: "2px 2px 0 black", background: "white", fontFamily: FONT }}
            >
              ? DOCS
            </button>
          </div>
        </div>

        {/* ── NETWORK BANNER ── */}
        <button onClick={() => setShowPulse(true)}
                className="mx-4 mt-4 border-2 border-black p-3 w-[calc(100%-2rem)] text-left active:translate-y-0.5 transition-none"
                style={{ background: PINK, boxShadow: "4px 4px 0 black" }}>
          <p className="text-[9px] font-black tracking-widest text-white/70 uppercase mb-1">
            ⚡ NETWORK UPDATE
          </p>
          <p className="text-sm font-black text-white leading-tight mb-2">
            Network Expansion — 400+ new Ethereum projects added to Discovery.
          </p>
          <p className="text-[10px] font-black text-white/80 uppercase tracking-wider">
            READ DETAILS →
          </p>
        </button>

        {/* ── HOW IT WORKS TEASER (shown when feed is empty) ── */}
        {!loading && items.length === 0 && (
          <div className="mx-4 mt-4 border-2 border-black p-4"
               style={{ background: "#fafafa", boxShadow: "3px 3px 0 black" }}>
            <p className="text-[9px] font-black tracking-widest uppercase mb-2" style={{ color: PINK }}>
              NEW TO ELARA?
            </p>
            <p className="text-xs font-bold text-black/60 leading-relaxed mb-3">
              Submit a GitHub contribution, earn rep through peer validation, and get paid by the AI agent.
            </p>
            <button onClick={() => setShowDocs(true)}
                    className="border-2 border-black px-3 py-2 text-[9px] font-black uppercase tracking-wider active:translate-y-0.5 transition-none"
                    style={{ background: "black", color: "white", boxShadow: `3px 3px 0 ${PINK}`, fontFamily: FONT }}>
              READ THE DOCS →
            </button>
          </div>
        )}

        {/* ── FEED ── */}
        <div className="px-4 pt-4 pb-28 space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="border-2 border-black p-4 animate-pulse"
                   style={{ boxShadow: "4px 4px 0 black" }}>
                <div className="flex gap-2 mb-3">
                  <div className="w-8 h-8 bg-black/10 border-2 border-black/20 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-black/10 w-1/3" />
                    <div className="h-2.5 bg-black/5 w-1/2" />
                  </div>
                </div>
                <div className="h-14 bg-black/5 border border-black/10" />
              </div>
            ))
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="w-16 h-16 border-4 border-black flex items-center justify-center text-2xl mb-4"
                   style={{ boxShadow: "4px 4px 0 black" }}>
                ⬡
              </div>
              <p className="text-sm font-black text-black uppercase">THE ATELIER AWAITS</p>
              <p className="text-xs font-bold text-black/50 mt-1 max-w-[200px]">No contributions yet. Be the first.</p>
            </div>
          ) : (
            <>
              {items.map((c) => (
                <ContributionCard
                  key={c.id}
                  contribution={c}
                  onAuthorClick={(fid, username, pfpUrl) =>
                    setViewingUser({ fid, username, displayName: username, pfpUrl })
                  }
                />
              ))}
              <p className="text-center text-[9px] tracking-[0.2em] text-black/30 uppercase py-2 font-black border-t-2 border-black">
                — END OF CURATED SELECTION —
              </p>
            </>
          )}
        </div>
      </div>

      {/* Overlay pages */}
      {showPulse && <NetworkPulsePage onClose={() => setShowPulse(false)} />}
      {showDocs && <HowItWorksPage onClose={() => setShowDocs(false)} />}
      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
      {viewingUser && (
        <UserProfileModal
          fid={viewingUser.fid}
          username={viewingUser.username}
          displayName={viewingUser.displayName}
          pfpUrl={viewingUser.pfpUrl}
          onClose={() => setViewingUser(null)}
        />
      )}
    </>
  );
}
