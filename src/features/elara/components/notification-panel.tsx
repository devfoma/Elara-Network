"use client";

import { useState, useEffect, useCallback } from "react";
import { getNotifications } from "@/db/actions/notification-actions";
import type { AppNotification } from "@/db/actions/notification-actions";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const ACCENT: Record<string, { bg: string; border: string; text: string }> = {
  green: { bg: "#e6f9ee", border: "#16a34a", text: "#16a34a" },
  red:   { bg: "#fff0f0", border: PINK,       text: PINK },
  pink:  { bg: "#fff0f8", border: PINK,       text: PINK },
  black: { bg: "#fafafa", border: "black",    text: "black" },
};

interface NotificationPanelProps {
  fid: number;
  onClose: () => void;
}

export function NotificationPanel({ fid, onClose }: NotificationPanelProps) {
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await getNotifications(fid);
      setNotifs(data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [fid]);

  useEffect(() => { load(); }, [load]);

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex flex-col" style={{ fontFamily: FONT }}>
      {/* Tap-outside to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Panel — slides up from header */}
      <div className="absolute top-[57px] inset-x-0 bottom-0 bg-white border-t-4 border-black flex flex-col overflow-hidden"
           style={{ boxShadow: "0 4px 0 black" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b-4 border-black"
             style={{ background: "black" }}>
          <div>
            <p className="text-[9px] font-black tracking-[0.2em] uppercase mb-0.5" style={{ color: PINK }}>INBOX</p>
            <h2 className="text-lg font-black text-white uppercase leading-none">NOTIFICATIONS</h2>
          </div>
          <div className="flex items-center gap-2">
            {notifs.length > 0 && (
              <span className="text-[9px] font-black px-2 py-0.5 border-2 border-white text-white uppercase tracking-wider">
                {notifs.length} NEW
              </span>
            )}
            <button onClick={onClose}
                    className="w-9 h-9 border-2 flex items-center justify-center font-black text-lg active:translate-y-0.5 transition-none"
                    style={{ borderColor: PINK, color: PINK }}>
              ✕
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
            </div>
          ) : notifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-6">
              <div className="w-16 h-16 border-4 border-black flex items-center justify-center text-3xl mb-4"
                   style={{ boxShadow: "4px 4px 0 black" }}>🔔</div>
              <p className="text-sm font-black text-black uppercase">ALL QUIET</p>
              <p className="text-xs font-bold text-black/40 mt-1 max-w-[220px] leading-relaxed">
                Submit a contribution or validate others&apos; work to see activity here.
              </p>
            </div>
          ) : (
            <div>
              {notifs.map((n, i) => {
                const accent = ACCENT[n.accentColor] ?? ACCENT.black;
                return (
                  <div key={n.id}
                       className={`flex items-start gap-3 px-4 py-3.5 ${i < notifs.length - 1 ? "border-b-2 border-black" : ""}`}
                       style={{ background: i % 2 === 0 ? "white" : "#fafafa" }}>

                    {/* Emoji badge */}
                    <div className="w-10 h-10 border-2 border-black flex items-center justify-center text-xl shrink-0 mt-0.5"
                         style={{ background: accent.bg, boxShadow: `2px 2px 0 ${accent.border}` }}>
                      {n.emoji}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <span className="text-[9px] font-black uppercase tracking-widest"
                              style={{ color: accent.text }}>
                          {n.title}
                        </span>
                        <span className="text-[9px] font-bold text-black/30 shrink-0 whitespace-nowrap">
                          {timeAgo(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-black/70 leading-relaxed">
                        {n.body}
                      </p>
                      {/* TX link for paid notifications */}
                      {n.txHash && (
                        <a href={`https://basescan.org/tx/${n.txHash}`}
                           target="_blank" rel="noopener noreferrer"
                           className="text-[9px] font-black mt-1 block underline uppercase tracking-wider"
                           style={{ color: PINK }}>
                          VIEW ON BASESCAN →
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Footer */}
              <div className="px-4 py-3 border-t-2 border-black text-center"
                   style={{ background: "#fafafa" }}>
                <p className="text-[9px] font-black text-black/30 uppercase tracking-widest">
                  — SHOWING LAST {notifs.length} NOTIFICATIONS —
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
