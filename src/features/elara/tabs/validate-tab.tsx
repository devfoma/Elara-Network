"use client";

import { useState, useEffect, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import {
  getPendingForValidation,
  validateContribution,
} from "@/db/actions/contribution-actions";
import { getGithubConnections } from "@/db/actions/github-actions";
import type { ContributionType } from "@/features/elara/types";
import { getTagColor, timeAgo, CONTRIBUTION_TYPE_META } from "@/features/elara/constants";

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f7df1e", Python: "#3572A5",
  Rust: "#dea584", Go: "#00ADD8", "C++": "#f34b7d", C: "#555555",
  Java: "#b07219", Kotlin: "#A97BFF", Swift: "#F05138",
  Ruby: "#701516", PHP: "#4F5D95", "C#": "#178600", Solidity: "#AA6746", Shell: "#89e051",
};
function langColor(lang: string): string { return LANG_COLORS[lang] ?? "#8a8a9a"; }

interface PendingContribution {
  id: string;
  type: ContributionType;
  url: string;
  title: string;
  description: string | null;
  repositoryName: string;
  submittedByUsername: string;
  submittedByPfp: string;
  submittedAt: Date;
  tags: string[];
  peerApprovals: number;
  peerRejections: number;
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

function ApprovalBar({ approvals, rejections }: { approvals: number; rejections: number }) {
  const total = Math.max(approvals + rejections, 3);
  const approvalPct = Math.round((approvals / total) * 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase">Peer Reviews</span>
        <span className="text-[10px] text-[#6b4fa0] font-semibold">{approvals}/3 approvals needed</span>
      </div>
      <div className="h-1.5 bg-[#ede8f8] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-500"
          style={{ width: `${approvalPct}%` }}
        />
      </div>
    </div>
  );
}

interface ValidationCardProps {
  contribution: PendingContribution;
  onVote: (id: string, verdict: "approve" | "reject", comment: string) => Promise<void>;
  topLanguage?: string | null;
}

function ValidationCard({ contribution, onVote, topLanguage }: ValidationCardProps) {
  const [comment, setComment] = useState("");
  const [voting, setVoting] = useState<"approve" | "reject" | null>(null);
  const [done, setDone] = useState(false);
  const actionLabel = CONTRIBUTION_TYPE_META[contribution.type].actionLabel;

  async function handleVote(verdict: "approve" | "reject") {
    setVoting(verdict);
    await onVote(contribution.id, verdict, comment);
    setDone(true);
  }

  if (done) {
    return (
      <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${voting === "approve" ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-400"}`}>
          {voting === "approve" ? <CheckIcon /> : <XIcon />}
        </div>
        <div>
          <p className="text-sm font-bold text-[#1a1a2e]">
            {voting === "approve" ? "Approved" : "Rejected"}
          </p>
          <p className="text-xs text-[#8a8a9a]">+5 reputation earned</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4 space-y-3">
      {/* Author */}
      <div className="flex items-center gap-2">
        <div className="relative shrink-0">
          <img
            src={contribution.submittedByPfp || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contribution.submittedByUsername}`}
            alt={contribution.submittedByUsername}
            className="w-8 h-8 rounded-full object-cover bg-[#ede8f8]"
          />
          {topLanguage && (
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-[1.5px] border-white"
              style={{ backgroundColor: langColor(topLanguage) }}
              title={topLanguage}
            />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-[#1a1a2e] truncate">
              {contribution.submittedByUsername}
            </p>
            {topLanguage && (
              <span className="flex items-center gap-1 text-[9px] font-bold text-[#8a8a9a] bg-[#f4f0fc] px-1.5 py-0.5 rounded-full shrink-0">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: langColor(topLanguage) }} />
                {topLanguage}
              </span>
            )}
          </div>
          <p className="text-xs text-[#8a8a9a]">
            {actionLabel}{" "}
            <span className="text-[#6b4fa0] font-medium">{contribution.repositoryName}</span>
          </p>
        </div>
        <span className="text-xs text-[#8a8a9a] shrink-0">
          {timeAgo(contribution.submittedAt.toString())}
        </span>
      </div>

      {/* Content */}
      <div className="bg-[#f8f6fc] rounded-xl p-3">
        <p className="text-sm font-semibold text-[#2d2d3a] leading-snug line-clamp-3">
          {contribution.description ?? contribution.title}
        </p>
      </div>

      {/* URL */}
      <a
        href={contribution.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-xs text-[#6b4fa0] font-medium truncate min-h-[36px] active:opacity-70"
      >
        <ExternalLinkIcon />
        <span className="truncate">{contribution.url}</span>
      </a>

      {/* Tags */}
      {contribution.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {contribution.tags.map((tag) => (
            <span key={tag} className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${getTagColor(tag)}`}>
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Approval bar */}
      <ApprovalBar approvals={contribution.peerApprovals} rejections={contribution.peerRejections} />

      {/* Comment */}
      <textarea
        placeholder="Optional comment..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        className="w-full bg-[#f8f6fc] border-0 rounded-xl px-3 py-2.5 text-xs text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 resize-none"
      />

      {/* Vote buttons */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          onClick={() => handleVote("reject")}
          disabled={voting !== null}
          className="flex items-center justify-center gap-2 py-3 rounded-full bg-[#fff0f0] text-red-400 font-semibold text-sm active:scale-95 transition-all min-h-[44px] disabled:opacity-50"
        >
          <XIcon />
          Reject
        </button>
        <button
          onClick={() => handleVote("approve")}
          disabled={voting !== null}
          className="flex items-center justify-center gap-2 py-3 rounded-full bg-[#f0faf5] text-emerald-600 font-semibold text-sm active:scale-95 transition-all min-h-[44px] disabled:opacity-50"
        >
          <CheckIcon />
          Approve
        </button>
      </div>
    </div>
  );
}

export function ValidateTab() {
  const { data: user } = useFarcasterUser();
  const [items, setItems] = useState<PendingContribution[]>([]);
  const [githubMap, setGithubMap] = useState<Record<number, string | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user?.fid) return;
    try {
      setLoading(true);
      const data = await getPendingForValidation(user.fid, 20);
      setItems(data as PendingContribution[]);

      const fids = [...new Set((data as PendingContribution[]).map((c) => c.submittedByFid))];
      try {
        const ghData = await getGithubConnections(fids);
        const map: Record<number, string | null> = {};
        for (const g of ghData) map[g.fid] = g.topLanguage;
        setGithubMap(map);
      } catch { /* non-critical */ }
    } catch {
      setError("Could not load the validation queue.");
    } finally {
      setLoading(false);
    }
  }, [user?.fid]);

  useEffect(() => { load(); }, [load]);

  async function handleVote(id: string, verdict: "approve" | "reject", comment: string) {
    if (!user?.fid || !user?.username) return;
    try {
      await validateContribution({
        contributionId: id,
        verdict,
        comment: comment || undefined,
        validatorFid: user.fid,
        validatorUsername: user.username,
      });
    } catch (e) {
      // silently handle — card shows done state regardless
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#6b4fa0] border-t-transparent animate-spin" />
          <p className="text-xs text-[#8a8a9a]">Loading validation queue...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-sm font-semibold text-[#2d2d3a] mb-1">Could not load queue</p>
          <p className="text-xs text-[#8a8a9a] mb-4">{error}</p>
          <button onClick={load} className="text-sm text-[#6b4fa0] font-semibold min-h-[44px] active:opacity-70">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="px-4 pt-5 pb-4">
        <p className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase mb-1">
          Peer Review
        </p>
        <h1 className="text-2xl font-black text-[#1a1a2e] leading-tight">
          Validate the <span className="italic text-[#6b4fa0]">Atelier.</span>
        </h1>
        <p className="text-xs text-[#5a5a6e] mt-1">
          Each approval earns you +5 reputation. 3 approvals validates a contribution.
        </p>
      </div>

      {/* Stats strip */}
      <div className="mx-4 mb-4 bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4 flex items-center gap-4">
        <div className="flex-1 text-center">
          <p className="text-xl font-black text-[#6b4fa0]">{items.length}</p>
          <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">Pending</p>
        </div>
        <div className="w-px h-8 bg-[#ede8f8]" />
        <div className="flex-1 text-center">
          <p className="text-xl font-black text-[#1a1a2e]">+5</p>
          <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">Rep / vote</p>
        </div>
        <div className="w-px h-8 bg-[#ede8f8]" />
        <div className="flex-1 text-center">
          <p className="text-xl font-black text-[#1a1a2e]">3</p>
          <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">To validate</p>
        </div>
      </div>

      {/* Queue */}
      <div className="px-4 pb-24 space-y-3">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-[#6b4fa0]">
            <SparkleIcon />
            <p className="text-sm font-bold text-[#2d2d3a] mt-3">Queue is clear</p>
            <p className="text-xs text-[#8a8a9a] mt-1 max-w-[220px]">
              All contributions have been reviewed. Check back soon.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <ValidationCard
              key={item.id}
              contribution={item}
              onVote={handleVote}
              topLanguage={githubMap[item.submittedByFid] ?? null}
            />
          ))
        )}
      </div>
    </div>
  );
}
