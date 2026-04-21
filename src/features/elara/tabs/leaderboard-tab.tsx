"use client";

import { useState, useEffect } from "react";
import { getLeaderboard } from "@/db/actions/contribution-actions";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";

interface LeaderboardEntry {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
  score: number;
  totalContributions: number;
  validatedContributions: number;
  totalValidations: number;
}

function TrophyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="8 21 12 21 16 21" />
      <line x1="12" y1="17" x2="12" y2="21" />
      <path d="M7 4H17V13C17 15.76 14.76 18 12 18C9.24 18 7 15.76 7 13V4Z" />
      <path d="M7 6H3V10C3 11.1 3.9 12 5 12H7" />
      <path d="M17 6H21V10C21 11.1 20.1 12 19 12H17" />
    </svg>
  );
}

function MedalIcon({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#f4c542" stroke="#c9a227" strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
        <text x="12" y="16" textAnchor="middle" fill="#7a5c00" fontSize="10" fontWeight="bold" stroke="none">1</text>
      </svg>
    );
  }
  if (rank === 2) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#c0c0c0" stroke="#a0a0a0" strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
        <text x="12" y="16" textAnchor="middle" fill="#555" fontSize="10" fontWeight="bold" stroke="none">2</text>
      </svg>
    );
  }
  if (rank === 3) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#cd7f32" stroke="#a0622a" strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
        <text x="12" y="16" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold" stroke="none">3</text>
      </svg>
    );
  }
  return (
    <span className="text-xs font-black text-[#b0b0c0] w-5 text-center">
      {rank}
    </span>
  );
}

function ScoreBar({ score, maxScore }: { score: number; maxScore: number }) {
  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return (
    <div className="h-1 bg-[#ede8f8] rounded-full overflow-hidden mt-1.5">
      <div
        className="h-full bg-gradient-to-r from-[#7b5fb5] to-[#5a4080] rounded-full"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  rank: number;
  maxScore: number;
  isMe: boolean;
}

function LeaderboardRow({ entry, rank, maxScore, isMe }: LeaderboardRowProps) {
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
        isMe
          ? "bg-[#ede8f8] border-2 border-[#6b4fa0]/20"
          : "bg-white shadow-[0_2px_8px_rgba(107,79,160,0.06)]"
      }`}
    >
      {/* Rank */}
      <div className="w-6 flex items-center justify-center shrink-0">
        <MedalIcon rank={rank} />
      </div>

      {/* Avatar */}
      <img
        src={entry.pfpUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.username}`}
        alt={entry.displayName}
        className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm bg-[#ede8f8] shrink-0"
      />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-sm font-black text-[#1a1a2e] truncate">{entry.displayName}</p>
          {isMe && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#6b4fa0] text-white tracking-wide shrink-0">
              YOU
            </span>
          )}
        </div>
        <p className="text-[10px] text-[#8a8a9a] truncate">@{entry.username}</p>
        <ScoreBar score={entry.score} maxScore={maxScore} />
      </div>

      {/* Score */}
      <div className="text-right shrink-0">
        <p className="text-lg font-black text-[#6b4fa0]">{entry.score}</p>
        <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">Rep</p>
      </div>
    </div>
  );
}

export function LeaderboardTab() {
  const { data: user } = useFarcasterUser();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getLeaderboard(20);
        setEntries(data as LeaderboardEntry[]);
      } catch {
        setError("Could not load the leaderboard.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const maxScore = entries[0]?.score ?? 1;
  const myRank = user?.fid
    ? entries.findIndex((e) => e.fid === user.fid) + 1
    : 0;

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#6b4fa0] border-t-transparent animate-spin" />
          <p className="text-xs text-[#8a8a9a]">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 text-center">
        <div>
          <p className="text-sm font-semibold text-[#2d2d3a] mb-1">Could not load leaderboard</p>
          <p className="text-xs text-[#8a8a9a]">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="px-4 pt-5 pb-4">
        <p className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase mb-1">
          Rankings
        </p>
        <h1 className="text-2xl font-black text-[#1a1a2e] leading-tight">
          The <span className="italic text-[#6b4fa0]">Atelier</span> Board
        </h1>
        <p className="text-xs text-[#5a5a6e] mt-1">
          Ranked by reputation score. Submit and validate work to climb.
        </p>
      </div>

      {/* My rank card (if on board) */}
      {myRank > 0 && (
        <div className="mx-4 mb-4 bg-gradient-to-br from-[#7b5fb5] to-[#5a4080] rounded-2xl p-4 text-white">
          <p className="text-[10px] font-bold tracking-widest text-white/70 uppercase mb-1">
            Your Rank
          </p>
          <div className="flex items-center gap-3">
            <div className="text-white">
              <TrophyIcon />
            </div>
            <div>
              <p className="text-2xl font-black">#{myRank}</p>
              <p className="text-xs text-white/70">
                {entries[myRank - 1]?.score ?? 0} reputation points
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="text-[#6b4fa0]"><TrophyIcon /></div>
          <p className="text-sm font-bold text-[#2d2d3a] mt-3">No rankings yet</p>
          <p className="text-xs text-[#8a8a9a] mt-1 max-w-[220px]">
            Submit and validate contributions to earn reputation and appear here.
          </p>
        </div>
      ) : (
        <div className="px-4 pb-24 space-y-2">
          {entries.map((entry, i) => (
            <LeaderboardRow
              key={entry.fid}
              entry={entry}
              rank={i + 1}
              maxScore={maxScore}
              isMe={user?.fid === entry.fid}
            />
          ))}
        </div>
      )}
    </div>
  );
}
