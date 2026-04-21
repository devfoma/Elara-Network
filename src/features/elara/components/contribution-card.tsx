"use client";

import type { Contribution } from "@/features/elara/types";
import { getTagColor, timeAgo, CONTRIBUTION_TYPE_META } from "@/features/elara/constants";

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f7df1e",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  "C++": "#f34b7d",
  C: "#555555",
  Java: "#b07219",
  Kotlin: "#A97BFF",
  Swift: "#F05138",
  Ruby: "#701516",
  PHP: "#4F5D95",
  "C#": "#178600",
  Solidity: "#AA6746",
  Shell: "#89e051",
};
function langColor(lang: string): string {
  return LANG_COLORS[lang] ?? "#8a8a9a";
}

// SVG icons for contribution card actions
function HeartIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function ShareArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  );
}

function StatusDot({ color }: { color: string }) {
  return <span className={`w-1.5 h-1.5 rounded-full inline-block ${color}`} />;
}

function StatusBadge({ status }: { status: Contribution["status"] }) {
  if (status === "validated") {
    return (
      <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
        <StatusDot color="bg-emerald-500" />
        VALIDATED
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="flex items-center gap-1 text-[11px] font-semibold text-red-400">
        <StatusDot color="bg-red-400" />
        REJECTED
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-[11px] font-semibold text-[#9b8ab5]">
      <StatusDot color="bg-[#c4b8d8]" />
      PENDING
    </span>
  );
}

interface ContributionCardProps {
  contribution: Contribution;
  githubTopLanguage?: string | null;
}

export function ContributionCard({ contribution, githubTopLanguage }: ContributionCardProps) {
  const actionLabel = CONTRIBUTION_TYPE_META[contribution.type].actionLabel;

  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
      {/* Author row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <img
              src={contribution.submittedByPfp}
              alt={contribution.submittedByUsername}
              className="w-8 h-8 rounded-full object-cover bg-[#ede8f8]"
            />
            {githubTopLanguage && (
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-[1.5px] border-white"
                style={{ backgroundColor: langColor(githubTopLanguage) }}
                title={githubTopLanguage}
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-[#1a1a2e] truncate">
                {contribution.submittedByUsername}
              </span>
              {githubTopLanguage && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-[#8a8a9a] bg-[#f4f0fc] px-1.5 py-0.5 rounded-full shrink-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: langColor(githubTopLanguage) }}
                  />
                  {githubTopLanguage}
                </span>
              )}
            </div>
            <span className="text-xs text-[#8a8a9a]">
              {actionLabel}{" "}
              <span className="text-[#6b4fa0] font-medium truncate">
                {contribution.repositoryName}
              </span>
            </span>
          </div>
        </div>
        <span className="text-xs text-[#8a8a9a] shrink-0 ml-2">
          {timeAgo(contribution.submittedAt)}
        </span>
      </div>

      {/* Content */}
      <div className="bg-[#f8f6fc] rounded-xl p-3 mb-3">
        <p className="text-sm text-[#2d2d3a] font-medium leading-snug line-clamp-3">
          {contribution.description ?? contribution.title}
        </p>
      </div>

      {/* Tags */}
      {contribution.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {contribution.tags.map((tag) => (
            <span
              key={tag}
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${getTagColor(tag)}`}
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-[#f0edf8]">
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-1.5 text-[#8a8a9a] active:scale-95 transition-transform min-h-[44px] pr-2">
            <HeartIcon />
            <span className="text-xs">{contribution.peerApprovals}</span>
          </button>
          <button className="flex items-center gap-1.5 text-[#c4b8d8] active:scale-95 transition-transform min-h-[44px] pr-2">
            <ShareArrowIcon />
            <span className="text-xs">{contribution.peerRejections}</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={contribution.status} />
          <button className="text-[#8a8a9a] min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-95 transition-transform">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
