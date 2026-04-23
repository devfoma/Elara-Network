"use client";

import { useState, useEffect } from "react";
import { useFarcasterUser, ShareButton } from "@/neynar-farcaster-sdk/mini";
import { useUser } from "@/neynar-web-sdk/neynar";
import { ContributionCard } from "@/features/elara/components/contribution-card";
import { WalletSection } from "@/features/elara/components/wallet-section";
import { getMyContributions, getMyReputation } from "@/db/actions/contribution-actions";
import type { Contribution } from "@/features/elara/types";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

export function ProfileTab() {
  const { data: fcUser, isLoading } = useFarcasterUser();
  const { data: fullUser } = useUser(fcUser?.fid ?? 0);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [repScore, setRepScore] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const displayName = fullUser?.display_name ?? fcUser?.displayName ?? "Developer";
  const username = fullUser?.username ?? fcUser?.username ?? "anon";
  const pfpUrl = fullUser?.pfp_url ?? fcUser?.pfpUrl ?? `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;
  const bio = fullUser?.profile?.bio?.text ?? "Building the intersection of social protocols and elegant code.";
  const followers = fullUser?.follower_count ?? 0;
  const following = fullUser?.following_count ?? 0;

  useEffect(() => {
    async function load() {
      if (!fcUser?.fid) return;
      try {
        const [contribs, rep] = await Promise.all([
          getMyContributions(fcUser.fid),
          getMyReputation(fcUser.fid),
        ]);
        setContributions(contribs.map((r) => ({
          id: r.id, type: r.type, url: r.url, title: r.title,
          description: r.description ?? undefined, repositoryName: r.repositoryName,
          repositoryUrl: r.repositoryUrl, status: r.status, submittedByFid: r.submittedByFid,
          submittedByUsername: r.submittedByUsername, submittedByPfp: r.submittedByPfp,
          submittedAt: r.submittedAt.toISOString(), tags: r.tags,
          peerApprovals: r.peerApprovals, peerRejections: r.peerRejections, score: r.score ?? undefined,
        })));
        setRepScore(rep?.score ?? 0);
      } catch { /* defaults */ }
      finally { setLoadingData(false); }
    }
    load();
  }, [fcUser?.fid]);

  const validated = contributions.filter((c) => c.status === "validated").length;
  const pct = contributions.length > 0 ? Math.round((validated / contributions.length) * 100) : 0;

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ fontFamily: FONT }}>
        <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>
      {/* ── PROFILE HERO ── */}
      <div className="border-b-4 border-black px-4 pt-5 pb-5">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <img src={pfpUrl} alt={displayName}
                 className="w-20 h-20 border-4 border-black object-cover"
                 style={{ boxShadow: `4px 4px 0 ${PINK}` }} />
            <div className="absolute -bottom-1 -right-1 w-7 h-7 border-2 border-black flex items-center justify-center text-white text-sm font-black"
                 style={{ background: PINK }}>
              ✓
            </div>
          </div>
          <div className="flex-1 min-w-0 pt-1">
            <h2 className="text-xl font-black text-black uppercase leading-tight truncate">{displayName}</h2>
            <p className="text-xs font-bold text-black/50 mb-2">@{username}</p>
            {/* Follower counts */}
            <div className="flex gap-4">
              <div>
                <span className="text-base font-black text-black">
                  {followers >= 1000 ? `${(followers / 1000).toFixed(1)}k` : followers}
                </span>
                <span className="text-[9px] font-black text-black/40 uppercase tracking-wider ml-1">FOLLOWERS</span>
              </div>
              <div>
                <span className="text-base font-black text-black">
                  {following >= 1000 ? `${(following / 1000).toFixed(1)}k` : following}
                </span>
                <span className="text-[9px] font-black text-black/40 uppercase tracking-wider ml-1">FOLLOWING</span>
              </div>
            </div>
          </div>
        </div>
        <p className="text-xs font-bold text-black/60 mt-3 leading-relaxed border-l-4 pl-3"
           style={{ borderColor: PINK }}>
          {bio}
        </p>

        {/* Action buttons */}
        <div className="flex gap-2 mt-4">
          <button className="flex-1 py-3 border-2 border-black font-black text-xs uppercase tracking-wider text-white min-h-[44px] active:translate-y-0.5 transition-none"
                  style={{ background: "black", boxShadow: "3px 3px 0 black" }}>
            FOLLOW
          </button>
          <div className="flex-1 min-h-[44px]" style={{ background: PINK, color: "white", boxShadow: `3px 3px 0 black`, fontFamily: FONT }}>
            <ShareButton
              text={`Check out my GitHub contributions on Elara Network — The Curated Developer Atelier.`}
              queryParams={{ username }}
              className="w-full h-full py-3 border-2 border-black font-black text-xs uppercase tracking-wider text-white active:translate-y-0.5 transition-none"
            >
              SHARE PROFILE
            </ShareButton>
          </div>
        </div>
      </div>

      {/* ── STATS BOX ── */}
      <div className="border-b-4 border-black">
        <div className="flex">
          {[
            { value: repScore, label: "REP SCORE" },
            { value: contributions.length, label: "CONTRIBS" },
            { value: validated, label: "VALIDATED" },
          ].map((s, i) => (
            <div key={s.label} className={`flex-1 py-4 text-center ${i < 2 ? "border-r-2 border-black" : ""}`}>
              {loadingData && s.label === "REP SCORE" ? (
                <div className="h-7 w-10 mx-auto bg-black/10 border border-black/20 animate-pulse mb-1" />
              ) : (
                <p className="text-2xl font-black text-black">{s.value}</p>
              )}
              <p className="text-[8px] font-black tracking-widest text-black/40 uppercase">{s.label}</p>
            </div>
          ))}
        </div>
        {/* Validation rate bar */}
        <div className="px-4 pb-3">
          <div className="flex justify-between mb-1">
            <span className="text-[9px] font-black uppercase tracking-wider text-black/40">VALIDATION RATE</span>
            <span className="text-[9px] font-black" style={{ color: PINK }}>{pct}%</span>
          </div>
          <div className="h-2 border-2 border-black bg-white overflow-hidden">
            <div className="h-full transition-all" style={{ width: `${pct}%`, background: PINK }} />
          </div>
        </div>
      </div>

      {/* ── WALLET ── */}
      {fcUser?.fid && (
        <WalletSection fid={fcUser.fid} fullUser={fullUser ?? null} />
      )}

      {/* ── CONTRIBUTIONS ── */}
      <div className="px-4 pt-4 pb-28">
        <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-3">
          RECENT CONTRIBUTIONS
        </p>
        {loadingData ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="border-2 border-black/20 p-4 animate-pulse"
                   style={{ boxShadow: "3px 3px 0 black/10" }}>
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
          <div className="text-center py-10 border-2 border-black/20 border-dashed">
            <p className="text-sm font-black text-black uppercase">NO CONTRIBUTIONS YET</p>
            <p className="text-xs font-bold text-black/40 mt-1">Submit your first contribution to get started.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {contributions.slice(0, 5).map((c) => (
              <ContributionCard key={c.id} contribution={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
