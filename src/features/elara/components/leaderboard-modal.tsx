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

interface LeaderboardModalProps {
  onClose: () => void;
}

interface ViewingUser {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
}

function rankLabel(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `${rank}`;
}

export function LeaderboardModal({ onClose }: LeaderboardModalProps) {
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

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ fontFamily: FONT, top: 57 }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />

      {/* Modal — slides up from bottom, ~85vh */}
      <div
        className="absolute bottom-0 left-0 right-0 flex flex-col border-t-4 border-x-4 border-black bg-white overflow-hidden"
        style={{
          height: "85dvh",
          boxShadow: "0 -6px 0 black",
        }}
      >
        {/* ── HEADER ── */}
        <div
          className="shrink-0 flex items-center justify-between px-4 py-3 border-b-4 border-black"
          style={{ background: "black" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 flex items-center justify-center text-xl border-2 border-white/20"
              style={{ background: PINK }}
            >
              🏆
            </div>
            <div>
              <p className="text-[9px] font-black tracking-[0.2em] text-white/40 uppercase leading-none mb-0.5">
                RANKINGS
              </p>
              <p className="text-sm font-black text-white uppercase leading-none">
                THE <span style={{ color: PINK }}>ATELIER</span> BOARD
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 border-2 flex items-center justify-center font-black text-lg active:translate-y-0.5 transition-none"
            style={{ borderColor: PINK, color: PINK, background: "black" }}
          >
            ✕
          </button>
        </div>

        {/* ── YOUR RANK STRIP ── */}
        {myRank > 0 && (
          <div
            className="shrink-0 flex items-center gap-3 px-4 py-3 border-b-2 border-black"
            style={{ background: PINK }}
          >
            <span className="text-2xl">{rankLabel(myRank)}</span>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-black tracking-widest text-white/60 uppercase mb-0.5">
                YOUR RANK
              </p>
              <p className="text-lg font-black text-white leading-none">
                #{myRank} · {entries[myRank - 1]?.score ?? 0} REP
              </p>
            </div>
            <p className="text-[9px] font-black text-white/60 uppercase tracking-wider">
              SUBMIT + VALIDATE TO CLIMB
            </p>
          </div>
        )}

        {/* ── LIST ── */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center px-6">
              <div
                className="w-16 h-16 border-4 border-black flex items-center justify-center text-2xl mb-4"
                style={{ boxShadow: `4px 4px 0 ${PINK}` }}
              >
                🏆
              </div>
              <p className="text-sm font-black text-black uppercase">
                NO RANKINGS YET
              </p>
              <p className="text-xs font-bold text-black/40 mt-1 max-w-[200px]">
                Submit and validate work to earn rep and appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-0 pb-8">
              {entries.map((entry, i) => {
                const isMe = user?.fid === entry.fid;
                const pct = Math.round((entry.score / maxScore) * 100);
                return (
                  <button
                    key={entry.fid}
                    onClick={() => setViewingUser({
                      fid: entry.fid,
                      username: entry.username,
                      displayName: entry.displayName,
                      pfpUrl: entry.pfpUrl,
                    })}
                    className="w-full flex items-center gap-3 px-4 py-3 border-b-2 border-black text-left active:opacity-80 transition-none"
                    style={{
                      background: isMe ? PINK : i % 2 === 0 ? "white" : "#fafafa",
                    }}
                  >
                    {/* Rank */}
                    <div className="w-8 text-center shrink-0">
                      <span
                        className={`text-base font-black ${isMe ? "text-white" : "text-black"}`}
                      >
                        {rankLabel(i + 1)}
                      </span>
                    </div>

                    {/* Avatar */}
                    <img
                      src={
                        entry.pfpUrl ||
                        `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.username}`
                      }
                      alt={entry.displayName}
                      className="w-10 h-10 border-2 border-black object-cover shrink-0"
                    />

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p
                          className={`text-sm font-black truncate uppercase ${isMe ? "text-white" : "text-black"}`}
                        >
                          {entry.displayName}
                        </p>
                        {isMe && (
                          <span className="text-[8px] font-black px-1.5 py-0.5 bg-white text-black border border-black/20 shrink-0 uppercase tracking-wider">
                            YOU
                          </span>
                        )}
                      </div>
                      {/* Rep bar */}
                      <div
                        className="h-1.5 border"
                        style={{
                          borderColor: isMe ? "rgba(255,255,255,0.4)" : "black",
                          background: isMe ? "rgba(255,255,255,0.2)" : "white",
                        }}
                      >
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            background: isMe ? "white" : PINK,
                          }}
                        />
                      </div>
                    </div>

                    {/* Score */}
                    <div className="text-right shrink-0">
                      <p
                        className={`text-lg font-black ${isMe ? "text-white" : "text-black"}`}
                      >
                        {entry.score}
                      </p>
                      <p
                        className={`text-[8px] font-black uppercase tracking-widest ${isMe ? "text-white/60" : "text-black/40"}`}
                      >
                        REP
                      </p>
                    </div>

                    {/* Tap arrow */}
                    <span className={`text-sm shrink-0 ${isMe ? "text-white/40" : "text-black/20"}`}>›</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>

    {/* User profile stacked on top */}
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
