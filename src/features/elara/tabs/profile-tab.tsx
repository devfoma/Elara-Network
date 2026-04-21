"use client";

import { useState, useEffect } from "react";
import { useFarcasterUser, ShareButton } from "@/neynar-farcaster-sdk/mini";
import { useUser } from "@/neynar-web-sdk/neynar";
import { ContributionCard } from "@/features/elara/components/contribution-card";
import { GithubConnectCard } from "@/features/elara/components/github-connect-card";
import {
  getMyContributions,
  getMyReputation,
} from "@/db/actions/contribution-actions";
import type { Contribution } from "@/features/elara/types";

function StatBlock({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-xl font-black text-[#6b4fa0]">{value}</p>
      <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">
        {label}
      </p>
    </div>
  );
}

function ContributionBar({
  validated,
  total,
}: {
  validated: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((validated / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase">
          Signature Graph
        </span>
        <span className="text-[10px] text-[#6b4fa0] font-semibold">{pct}%</span>
      </div>
      <div className="h-1.5 bg-[#ede8f8] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#7b5fb5] to-[#5a4080] rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ProfileTab() {
  const { data: fcUser, isLoading } = useFarcasterUser();
  const { data: fullUser } = useUser(fcUser?.fid ?? 0);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [repScore, setRepScore] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const displayName =
    fullUser?.display_name ?? fcUser?.displayName ?? "Developer";
  const username =
    fullUser?.username ?? fcUser?.username ?? "anon";
  const pfpUrl =
    fullUser?.pfp_url ??
    fcUser?.pfpUrl ??
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;
  const bio =
    fullUser?.profile?.bio?.text ??
    "Building the intersection of social protocols and elegant code.";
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
        setContributions(
          contribs.map((r) => ({
            id: r.id,
            type: r.type,
            url: r.url,
            title: r.title,
            description: r.description ?? undefined,
            repositoryName: r.repositoryName,
            repositoryUrl: r.repositoryUrl,
            status: r.status,
            submittedByFid: r.submittedByFid,
            submittedByUsername: r.submittedByUsername,
            submittedByPfp: r.submittedByPfp,
            submittedAt: r.submittedAt.toISOString(),
            tags: r.tags,
            peerApprovals: r.peerApprovals,
            peerRejections: r.peerRejections,
            score: r.score ?? undefined,
          })),
        );
        setRepScore(rep?.score ?? 0);
      } catch {
        // fall through with defaults
      } finally {
        setLoadingData(false);
      }
    }
    load();
  }, [fcUser?.fid]);

  const validated = contributions.filter((c) => c.status === "validated").length;

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#6b4fa0] border-t-transparent animate-spin" />
          <p className="text-xs text-[#8a8a9a]">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Avatar + name */}
      <div className="flex flex-col items-center pt-6 pb-4 px-4">
        <div className="relative mb-4">
          <img
            src={pfpUrl}
            alt={displayName}
            className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-[0_4px_16px_rgba(107,79,160,0.2)] bg-[#ede8f8]"
          />
          <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#6b4fa0] flex items-center justify-center shadow-md text-white">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-black text-[#1a1a2e] mb-0.5">
          {displayName}
        </h2>
        <p className="text-sm text-[#8a8a9a] mb-2">@{username}</p>
        <p className="text-sm text-[#5a5a6e] text-center leading-relaxed max-w-[280px] mb-5">
          {bio}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-8 mb-5">
          <StatBlock
            value={followers >= 1000 ? `${(followers / 1000).toFixed(1)}k` : followers}
            label="Followers"
          />
          <StatBlock
            value={following >= 1000 ? `${(following / 1000).toFixed(1)}k` : following}
            label="Following"
          />
          <StatBlock value={contributions.length} label="Contribs" />
        </div>

        {/* Action buttons */}
        <div className="w-full space-y-2">
          <button className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#7b5fb5] to-[#5a4080] text-white font-semibold text-sm active:scale-[0.98] transition-transform min-h-[44px]">
            Follow on Farcaster
          </button>
          <button className="w-full py-3.5 rounded-full bg-[#ede8f8] text-[#6b4fa0] font-semibold text-sm active:scale-[0.98] transition-transform min-h-[44px]">
            Message
          </button>
          <ShareButton
            text={`Check out my GitHub contributions on Elara Network — The Curated Developer Atelier.`}
            queryParams={{ username }}
            className="w-full py-3.5 rounded-full bg-[#ede8f8] text-[#6b4fa0] font-semibold text-sm active:scale-[0.98] transition-transform min-h-[44px]"
          >
            Share My Profile
          </ShareButton>
        </div>
      </div>

      {/* GitHub Connect Card */}
      {fcUser?.fid && <GithubConnectCard fid={fcUser.fid} />}

      {/* Contribution graph */}
      <div className="mx-4 mb-4 bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-black text-[#1a1a2e]">
            Contribution Graph
          </h3>
          <span className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-[#ede8f8] text-[#6b4fa0]">
            All Time
          </span>
        </div>
        <ContributionBar validated={validated} total={contributions.length} />
        <div className="flex gap-4 mt-4">
          <div className="flex-1 bg-[#f8f6fc] rounded-xl p-3 text-center">
            <p className="text-lg font-black text-[#6b4fa0]">{validated}</p>
            <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">
              Validated
            </p>
          </div>
          <div className="flex-1 bg-[#f8f6fc] rounded-xl p-3 text-center">
            <p className="text-lg font-black text-[#2d2d3a]">
              {contributions.length - validated}
            </p>
            <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">
              Pending
            </p>
          </div>
          <div className="flex-1 bg-[#f8f6fc] rounded-xl p-3 text-center">
            {loadingData ? (
              <div className="h-6 w-10 mx-auto bg-[#ede8f8] rounded animate-pulse" />
            ) : (
              <p className="text-lg font-black text-[#6b4fa0]">{repScore}</p>
            )}
            <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">
              Rep Score
            </p>
          </div>
        </div>
      </div>

      {/* Recent contributions */}
      <div className="px-4 pb-24">
        <h3 className="text-base font-black text-[#1a1a2e] mb-3">
          Recent Contributions
        </h3>
        {loadingData ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-4 animate-pulse">
                <div className="flex gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#ede8f8]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-[#ede8f8] rounded w-1/3" />
                    <div className="h-2.5 bg-[#f4f0fc] rounded w-1/2" />
                  </div>
                </div>
                <div className="h-12 bg-[#f4f0fc] rounded-xl" />
              </div>
            ))}
          </div>
        ) : contributions.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm font-semibold text-[#2d2d3a]">No contributions yet</p>
            <p className="text-xs text-[#8a8a9a] mt-1">
              Submit your first contribution to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {contributions.slice(0, 5).map((c) => (
              <ContributionCard key={c.id} contribution={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
