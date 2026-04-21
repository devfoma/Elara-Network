"use client";

import { useState, useEffect } from "react";
import { ContributionCard } from "@/features/elara/components/contribution-card";
import { getFeed } from "@/db/actions/contribution-actions";
import { getGithubConnections } from "@/db/actions/github-actions";
import type { Contribution } from "@/features/elara/types";

function SparkleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17 5.8 21.3l2.4-7.4L2 9.4h7.6z" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

export function PulseFeedTab() {
  const [items, setItems] = useState<Contribution[]>([]);
  const [githubMap, setGithubMap] = useState<Record<number, string | null>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getFeed(20);
        const mapped = data.map((r) => ({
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
        }));
        setItems(mapped);

        // Fetch GitHub top languages for all contributors
        const fids = [...new Set(mapped.map((c) => c.submittedByFid))];
        try {
          const ghData = await getGithubConnections(fids);
          const map: Record<number, string | null> = {};
          for (const g of ghData) map[g.fid] = g.topLanguage;
          setGithubMap(map);
        } catch {
          // non-critical — just skip badges
        }
      } catch {
        // fall through with empty feed
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="px-4 pt-5 pb-4">
        <p className="text-xs font-bold tracking-widest text-[#8a8a9a] uppercase mb-1">
          Curated updates from your creative network.
        </p>
        <h1 className="text-2xl font-black text-[#1a1a2e]">
          Latest <span className="italic text-[#6b4fa0]">Pulse</span>
        </h1>
      </div>

      {/* Network update banner */}
      <div className="mx-4 mb-3 bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full bg-[#6b4fa0] flex items-center justify-center shrink-0 text-white">
            <SparkleIcon />
          </div>
          <span className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase">
            Network Update
          </span>
        </div>
        <h3 className="text-sm font-black text-[#1a1a2e] mb-1">
          Network Expansion
        </h3>
        <p className="text-xs text-[#5a5a6e] mb-3">
          We&apos;ve integrated 400+ new Ethereum-based projects into the Elara
          Discovery engine.
        </p>
        <button className="text-xs font-semibold text-[#6b4fa0] flex items-center gap-1 min-h-[36px] active:opacity-70 transition-opacity">
          Read details
          <ArrowRightIcon />
        </button>
      </div>

      {/* Feed */}
      <div className="px-4 pb-24 space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4 animate-pulse"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-[#ede8f8]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 bg-[#ede8f8] rounded w-1/3" />
                  <div className="h-2.5 bg-[#f4f0fc] rounded w-1/2" />
                </div>
              </div>
              <div className="h-16 bg-[#f4f0fc] rounded-xl mb-3" />
              <div className="flex gap-2">
                <div className="h-5 w-16 bg-[#ede8f8] rounded-full" />
                <div className="h-5 w-12 bg-[#ede8f8] rounded-full" />
              </div>
            </div>
          ))
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-full bg-[#ede8f8] flex items-center justify-center text-[#6b4fa0] mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <p className="text-sm font-bold text-[#2d2d3a]">The atelier awaits</p>
            <p className="text-xs text-[#8a8a9a] mt-1 max-w-[220px]">
              No contributions yet. Be the first to submit your work.
            </p>
          </div>
        ) : (
          <>
            {items.map((c) => (
              <ContributionCard
                key={c.id}
                contribution={c}
                githubTopLanguage={githubMap[c.submittedByFid] ?? null}
              />
            ))}
            <p className="text-center text-[10px] tracking-widest text-[#b0b0c0] uppercase py-2">
              End of Curated Selection
            </p>
          </>
        )}
      </div>
    </div>
  );
}
