"use client";

import { useState, useEffect, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import {
  getPendingForValidation,
  validateContribution,
} from "@/db/actions/contribution-actions";
import type { ContributionType } from "@/features/elara/types";
import { timeAgo, CONTRIBUTION_TYPE_META } from "@/features/elara/constants";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

interface PendingContribution {
  id: string;
  type: ContributionType;
  url: string;
  title: string;
  description: string | null;
  repositoryName: string;
  submittedByFid: number;
  submittedByUsername: string;
  submittedByPfp: string;
  submittedAt: Date;
  tags: string[];
  peerApprovals: number;
  peerRejections: number;
}

interface ValidationCardProps {
  contribution: PendingContribution;
  onVote: (id: string, verdict: "approve" | "reject", comment: string) => Promise<void>;
}

function ValidationCard({ contribution, onVote }: ValidationCardProps) {
  const [comment, setComment] = useState("");
  const [voting, setVoting] = useState<"approve" | "reject" | null>(null);
  const [done, setDone] = useState(false);
  const actionLabel = CONTRIBUTION_TYPE_META[contribution.type].actionLabel;
  const total = Math.max(contribution.peerApprovals + contribution.peerRejections, 3);
  const pct = Math.round((contribution.peerApprovals / total) * 100);

  async function handleVote(verdict: "approve" | "reject") {
    setVoting(verdict);
    await onVote(contribution.id, verdict, comment);
    setDone(true);
  }

  if (done) {
    return (
      <div className="border-2 border-black p-4 flex items-center gap-3"
           style={{ boxShadow: "3px 3px 0 black", background: voting === "approve" ? "#e6f9ee" : "#fff0f0", fontFamily: FONT }}>
        <span className="text-xl">{voting === "approve" ? "✓" : "✕"}</span>
        <div>
          <p className="text-sm font-black text-black uppercase">
            {voting === "approve" ? "APPROVED" : "REJECTED"}
          </p>
          <p className="text-xs font-bold text-black/50">+5 reputation earned</p>
        </div>
      </div>
    );
  }

  return (
    <div className="border-2 border-black bg-white" style={{ boxShadow: "4px 4px 0 black", fontFamily: FONT }}>
      {/* Author strip */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b-2 border-black">
        <img
          src={contribution.submittedByPfp || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contribution.submittedByUsername}`}
          alt={contribution.submittedByUsername}
          className="w-8 h-8 border-2 border-black object-cover shrink-0"
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black text-black uppercase truncate">
            @{contribution.submittedByUsername}
          </p>
          <p className="text-[10px] text-black/50 font-bold">
            {actionLabel} <span className="text-black">{contribution.repositoryName}</span>
          </p>
        </div>
        <span className="text-[9px] text-black/40 font-bold shrink-0">
          {timeAgo(contribution.submittedAt.toString())}
        </span>
      </div>

      {/* Content */}
      <div className="px-3 py-3 border-b-2 border-black" style={{ background: "#fafafa" }}>
        <p className="text-sm font-bold text-black leading-snug line-clamp-3">
          {contribution.description ?? contribution.title}
        </p>
        <a href={contribution.url} target="_blank" rel="noopener noreferrer"
           className="text-[10px] font-black mt-1.5 block truncate underline"
           style={{ color: PINK }}>
          {contribution.url}
        </a>
      </div>

      {/* Tags */}
      {contribution.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3 py-2 border-b-2 border-black">
          {contribution.tags.map((tag) => (
            <span key={tag} className="text-[9px] font-black uppercase tracking-wider border-2 border-black px-2 py-0.5">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Approval bar */}
      <div className="px-3 py-2.5 border-b-2 border-black">
        <div className="flex justify-between mb-1">
          <span className="text-[9px] font-black uppercase tracking-wider text-black/40">PEER REVIEWS</span>
          <span className="text-[9px] font-black" style={{ color: PINK }}>{contribution.peerApprovals}/3 NEEDED</span>
        </div>
        <div className="h-2 border-2 border-black bg-white overflow-hidden">
          <div className="h-full transition-all" style={{ width: `${pct}%`, background: PINK }} />
        </div>
      </div>

      {/* Comment + buttons */}
      <div className="px-3 py-3 space-y-2.5">
        <textarea
          placeholder="Optional comment..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          className="w-full border-2 border-black px-3 py-2 text-xs text-black bg-white resize-none focus:outline-none"
          style={{ fontFamily: FONT }}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => handleVote("reject")}
            disabled={voting !== null}
            className="py-3 font-black text-sm uppercase tracking-wider border-2 border-black min-h-[44px] transition-none active:translate-y-0.5 disabled:opacity-50"
            style={{ background: "#fff0f0", color: PINK, boxShadow: "3px 3px 0 black", fontFamily: FONT }}>
            ✕ REJECT
          </button>
          <button
            onClick={() => handleVote("approve")}
            disabled={voting !== null}
            className="py-3 font-black text-sm uppercase tracking-wider border-2 border-black min-h-[44px] transition-none active:translate-y-0.5 disabled:opacity-50"
            style={{ background: "#e6f9ee", color: "#16a34a", boxShadow: "3px 3px 0 black", fontFamily: FONT }}>
            ✓ APPROVE
          </button>
        </div>
      </div>
    </div>
  );
}

export function ValidateTab() {
  const { data: user } = useFarcasterUser();
  const [items, setItems] = useState<PendingContribution[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (silent = false) => {
    if (!user?.fid) return;
    try {
      if (!silent) setLoading(true);
      const data = await getPendingForValidation(user.fid, 20);
      setItems(data as PendingContribution[]);
    } catch { /* ignore */ }
    finally { if (!silent) setLoading(false); }
  }, [user?.fid]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => load(true), 30_000);
    return () => clearInterval(t);
  }, [load]);

  async function handleVote(id: string, verdict: "approve" | "reject", comment: string) {
    if (!user?.fid || !user?.username) return;
    try {
      await validateContribution({ contributionId: id, verdict, comment: comment || undefined, validatorFid: user.fid, validatorUsername: user.username });
    } catch { /* silently handle */ }
  }

  return (
    <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>
      {/* Header */}
      <div className="border-b-4 border-black px-4 pt-5 pb-3 flex items-center justify-between">
        <div>
          <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-1">PEER REVIEW</p>
          <h1 className="text-2xl font-black text-black uppercase leading-none">
            VALIDATE THE <span style={{ color: PINK }}>ATELIER</span>
          </h1>
        </div>
        <button onClick={() => load(false)}
                className="w-10 h-10 border-2 border-black flex items-center justify-center font-black text-lg active:translate-y-0.5 transition-none"
                style={{ boxShadow: "2px 2px 0 black" }}>
          ↻
        </button>
      </div>

      {/* Stats strip */}
      <div className="flex border-b-4 border-black">
        {[
          { value: items.length, label: "PENDING" },
          { value: "+5", label: "REP/VOTE" },
          { value: "3", label: "TO VALIDATE" },
        ].map((s, i) => (
          <div key={s.label} className={`flex-1 py-3 text-center ${i < 2 ? "border-r-2 border-black" : ""}`}>
            <p className="text-xl font-black text-black">{s.value}</p>
            <p className="text-[8px] font-black tracking-widest text-black/40 uppercase">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="px-4 pt-4 pb-28 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="w-16 h-16 border-4 border-black flex items-center justify-center text-2xl mb-4"
                 style={{ boxShadow: "4px 4px 0 black" }}>✓</div>
            <p className="text-sm font-black text-black uppercase">QUEUE IS CLEAR</p>
            <p className="text-xs font-bold text-black/40 mt-1 max-w-[200px]">All contributions reviewed. Check back soon.</p>
          </div>
        ) : (
          items.map((item) => (
            <ValidationCard key={item.id} contribution={item} onVote={handleVote} />
          ))
        )}
      </div>
    </div>
  );
}
