"use client";

import { useState, useEffect } from "react";
import { getLeaderboard } from "@/db/actions/contribution-actions";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { UserProfileModal } from "@/features/elara/components/user-profile-modal";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

interface LeaderboardEntry {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
  score: number;
  totalContributions: number;
  validatedContributions: number;
}

interface ViewingUser {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
}

export function LeaderboardTab() {
  const { data: user } = useFarcasterUser();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingUser, setViewingUser] = useState<ViewingUser | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getLeaderboard(20);
        setEntries(data as LeaderboardEntry[]);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const maxScore = entries[0]?.score ?? 1;
  const myRank = user?.fid ? entries.findIndex((e) => e.fid === user.fid) + 1 : 0;

  const rankLabel = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `${rank}`;
  };

  return (
    <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>
      {/* Header */}
      <div className="border-b-4 border-black px-4 pt-5 pb-4">
        <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-1">RANKINGS</p>
        <h1 className="text-2xl font-black text-black uppercase leading-none">
          THE <span style={{ color: PINK }}>ATELIER</span> BOARD
        </h1>
        <p className="text-xs font-bold text-black/40 mt-1 uppercase tracking-wider">Submit and validate work to climb.</p>
      </div>

      {/* My rank */}
      {myRank > 0 && (
        <div className="mx-4 mt-4 border-2 border-black p-4 flex items-center gap-3"
             style={{ background: "black", boxShadow: `4px 4px 0 ${PINK}` }}>
          <span className="text-2xl">{rankLabel(myRank)}</span>
          <div>
            <p className="text-[9px] font-black tracking-widest text-white/50 uppercase mb-0.5">YOUR RANK</p>
            <p className="text-2xl font-black text-white leading-none">#{myRank}</p>
            <p className="text-xs text-white/50 font-bold">{entries[myRank - 1]?.score ?? 0} REP POINTS</p>
          </div>
        </div>
      )}

      <div className="px-4 pt-4 pb-28 space-y-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="w-16 h-16 border-4 border-black flex items-center justify-center text-2xl mb-4"
                 style={{ boxShadow: "4px 4px 0 #FF375F" }}>
              🏆
            </div>
            <p className="text-sm font-black text-black uppercase">NO RANKINGS YET</p>
            <p className="text-xs font-bold text-black/40 mt-1 max-w-[200px]">Submit and validate to earn rep and appear here.</p>
          </div>
        ) : (
          entries.map((entry, i) => {
            const isMe = user?.fid === entry.fid;
            const pct = Math.round((entry.score / maxScore) * 100);
            return (
              <button key={entry.fid}
                   onClick={() => setViewingUser({
                     fid: entry.fid, username: entry.username,
                     displayName: entry.displayName, pfpUrl: entry.pfpUrl,
                   })}
                   className="w-full flex items-center gap-3 p-3 border-2 border-black -mt-0.5 text-left active:opacity-80 transition-none"
                   style={{
                     background: isMe ? PINK : (i % 2 === 0 ? "white" : "#fafafa"),
                     boxShadow: isMe ? "3px 3px 0 black" : "none",
                   }}>
                {/* Rank */}
                <div className="w-8 text-center shrink-0">
                  <span className={`text-lg font-black ${isMe ? "text-white" : "text-black"}`}>
                    {rankLabel(i + 1)}
                  </span>
                </div>

                {/* Avatar */}
                <img
                  src={entry.pfpUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.username}`}
                  alt={entry.displayName}
                  className="w-10 h-10 border-2 border-black object-cover shrink-0"
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <p className={`text-sm font-black truncate uppercase ${isMe ? "text-white" : "text-black"}`}>
                      {entry.displayName}
                    </p>
                    {isMe && (
                      <span className="text-[8px] font-black px-1.5 py-0.5 bg-white text-black border border-white/30 shrink-0 uppercase tracking-wider">
                        YOU
                      </span>
                    )}
                  </div>
                  {/* Score bar */}
                  <div className={`h-1.5 mt-1 border ${isMe ? "border-white/40 bg-white/20" : "border-black bg-white"}`}>
                    <div className="h-full" style={{ width: `${pct}%`, background: isMe ? "white" : PINK }} />
                  </div>
                </div>

                {/* Score */}
                <div className="text-right shrink-0">
                  <p className={`text-lg font-black ${isMe ? "text-white" : "text-black"}`}>{entry.score}</p>
                  <p className={`text-[8px] font-black uppercase tracking-widest ${isMe ? "text-white/60" : "text-black/40"}`}>REP</p>
                </div>

                {/* Tap arrow */}
                <span className={`text-sm shrink-0 ${isMe ? "text-white/40" : "text-black/20"}`}>›</span>
              </button>
            );
          })
        )}
      </div>

      {viewingUser && (
        <UserProfileModal
          fid={viewingUser.fid}
          username={viewingUser.username}
          displayName={viewingUser.displayName}
          pfpUrl={viewingUser.pfpUrl}
          onClose={() => setViewingUser(null)}
        />
      )}
    </div>
  );
}
