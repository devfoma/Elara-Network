"use client";

import type { Contribution } from "@/features/elara/types";
import { timeAgo, CONTRIBUTION_TYPE_META } from "@/features/elara/constants";

function StatusBadge({ status }: { status: Contribution["status"] }) {
  const map = {
    validated: { label: "VALIDATED", bg: "black", color: "white" },
    rejected:  { label: "REJECTED",  bg: "#FF375F", color: "white" },
    pending:   { label: "PENDING",   bg: "white",   color: "black" },
  };
  const s = map[status];
  return (
    <span className="text-[9px] font-black tracking-widest uppercase px-2 py-0.5 border-2 border-black"
          style={{ background: s.bg, color: s.color, fontFamily: "Arial, sans-serif" }}>
      {s.label}
    </span>
  );
}

interface ContributionCardProps {
  contribution: Contribution;
  onAuthorClick?: (fid: number, username: string, pfpUrl: string) => void;
}

export function ContributionCard({ contribution, onAuthorClick }: ContributionCardProps) {
  const actionLabel = CONTRIBUTION_TYPE_META[contribution.type].actionLabel;

  return (
    <div className="bg-white border-2 border-black p-0"
         style={{ boxShadow: "4px 4px 0 black", fontFamily: "Arial, sans-serif" }}>

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2 border-b-2 border-black">
        <button
          className="flex items-center gap-2 min-w-0 text-left active:opacity-70 transition-none"
          onClick={() => onAuthorClick?.(
            contribution.submittedByFid,
            contribution.submittedByUsername,
            contribution.submittedByPfp,
          )}
          disabled={!onAuthorClick}
          style={{ cursor: onAuthorClick ? "pointer" : "default" }}
        >
          <img
            src={contribution.submittedByPfp}
            alt={contribution.submittedByUsername}
            className="w-8 h-8 border-2 border-black shrink-0 object-cover"
          />
          <div className="min-w-0">
            <span className="text-xs font-black text-black truncate block uppercase">
              @{contribution.submittedByUsername}
            </span>
            <span className="text-[10px] text-black/50">
              {actionLabel} <span className="font-bold text-black">{contribution.repositoryName}</span>
            </span>
          </div>
        </button>
        <span className="text-[9px] text-black/40 shrink-0 ml-2 font-bold">
          {timeAgo(contribution.submittedAt)}
        </span>
      </div>

      {/* ── BODY ── */}
      <div className="px-3 py-3 border-b-2 border-black" style={{ background: "#fafafa" }}>
        <p className="text-sm text-black font-bold leading-snug line-clamp-3">
          {contribution.description ?? contribution.title}
        </p>
      </div>

      {/* ── TAGS ── */}
      {contribution.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3 py-2 border-b-2 border-black">
          {contribution.tags.map((tag) => (
            <span key={tag}
                  className="text-[9px] font-black tracking-wider uppercase border-2 border-black px-2 py-0.5"
                  style={{ background: "white" }}>
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* ── FOOTER ── */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-1.5 min-h-[44px] font-black text-xs text-black">
            ♥ {contribution.peerApprovals}
          </button>
          <button className="flex items-center gap-1.5 min-h-[44px] font-bold text-xs text-black/40">
            ✕ {contribution.peerRejections}
          </button>
        </div>
        <StatusBadge status={contribution.status} />
      </div>
    </div>
  );
}
