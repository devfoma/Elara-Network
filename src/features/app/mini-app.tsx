"use client";

import { useState, useEffect } from "react";
import { useFarcasterUser, useSDKReady } from "@/neynar-farcaster-sdk/mini";
import { PulseFeedTab } from "@/features/elara/tabs/pulse-feed-tab";
import { ProfileTab } from "@/features/elara/tabs/profile-tab";
import { SubmitTab } from "@/features/elara/tabs/submit-tab";
import { ValidateTab } from "@/features/elara/tabs/validate-tab";
import { LeaderboardTab } from "@/features/elara/tabs/leaderboard-tab";
import { AgentTab } from "@/features/elara/tabs/agent-tab";
import { OnboardingScreen } from "@/features/elara/components/onboarding-screen";
import { NotificationPanel } from "@/features/elara/components/notification-panel";
import { getNotifications } from "@/db/actions/notification-actions";
import sdk from "@farcaster/miniapp-sdk";
import type { ActiveTab } from "@/features/elara/types";

const PINK = "#FF375F";
const FONT = "Arial, sans-serif";

// ── SVG Nav Icons ──────────────────────────────────────────────

function IconFeed({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
         stroke={active ? "white" : "black"} strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  );
}

function IconReview({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
         stroke={active ? "white" : "black"} strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

function IconSubmit({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
         stroke={active ? "white" : "black"} strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
}

function IconAgent({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
         stroke={active ? "white" : "black"} strokeWidth="2.2"
         strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v4" />
      <line x1="8" y1="16" x2="8" y2="16" strokeWidth="3" />
      <line x1="16" y1="16" x2="16" y2="16" strokeWidth="3" />
    </svg>
  );
}

function IconProfile({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
         stroke={active ? "white" : "black"} strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function IconBell({ hasDot }: { hasDot: boolean }) {
  return (
    <div className="relative">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
           stroke="black" strokeWidth="2.2"
           strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {hasDot && (
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-2 border-white"
              style={{ background: PINK }} />
      )}
    </div>
  );
}

// ── Nav config ────────────────────────────────────────────────

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  Icon: React.ComponentType<{ active: boolean }>;
}[] = [
  { id: "feed",     label: "FEED",   Icon: IconFeed    },
  { id: "validate", label: "REVIEW", Icon: IconReview  },
  { id: "submit",   label: "SUBMIT", Icon: IconSubmit  },
  { id: "agent",    label: "AGENT",  Icon: IconAgent   },
  { id: "profile",  label: "ME",     Icon: IconProfile },
];

// ── Splash ────────────────────────────────────────────────────

function SplashScreen() {
  return (
    <div className="h-dvh flex flex-col items-center justify-center bg-white gap-4"
         style={{ borderTop: `4px solid black` }}>
      <div className="w-20 h-20 bg-black flex items-center justify-center border-4 border-black"
           style={{ boxShadow: `4px 4px 0 ${PINK}` }}>
        <span className="text-white font-black text-3xl" style={{ fontFamily: FONT }}>E</span>
      </div>
      <p className="font-black text-black uppercase tracking-widest text-sm" style={{ fontFamily: FONT }}>
        LOADING...
      </p>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────

export function MiniApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("feed");
  const { data: user, isLoading: userLoading } = useFarcasterUser();
  const sdkReady = useSDKReady();
  const [signingIn, setSigningIn] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifCount, setNotifCount] = useState(0);

  // Load notification count for bell badge
  useEffect(() => {
    if (!user?.fid) return;
    getNotifications(user.fid)
      .then((data) => setNotifCount(data.length))
      .catch(() => {});
  }, [user?.fid]);

  if (!sdkReady || userLoading) return <SplashScreen />;

  const isInFarcasterClient =
    typeof window !== "undefined" && window.parent !== window;

  if (!user?.fid && isInFarcasterClient) {
    return (
      <OnboardingScreen
        isSigningIn={signingIn}
        onSignIn={async () => {
          setSigningIn(true);
          try {
            await sdk.actions.signIn({ nonce: Math.random().toString(36).slice(2) });
          } catch {
            try { await sdk.actions.addFrame(); } catch { /* dismissed */ }
          } finally {
            setTimeout(() => setSigningIn(false), 3000);
          }
        }}
      />
    );
  }

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-white" style={{ fontFamily: FONT }}>

      {/* ── TOP HEADER ── */}
      <header className="shrink-0 bg-white border-b-4 border-black px-3 py-2 flex items-center justify-between"
              style={{ borderColor: "black" }}>
        <div className="flex items-center gap-2.5">
          {user?.pfpUrl ? (
            <img src={user.pfpUrl} alt={user.displayName ?? "You"}
                 className="w-9 h-9 object-cover border-2 border-black"
                 style={{ boxShadow: `2px 2px 0 ${PINK}` }} />
          ) : (
            <div className="w-9 h-9 bg-black flex items-center justify-center border-2 border-black"
                 style={{ boxShadow: `2px 2px 0 ${PINK}` }}>
              <span className="text-white font-black text-sm">E</span>
            </div>
          )}
          <div>
            <p className="text-[9px] font-black tracking-[0.18em] text-black/40 uppercase leading-none mb-0.5">
              ELARA NETWORK
            </p>
            <p className="text-sm font-black text-black leading-none uppercase">
              @{user?.username ?? user?.displayName ?? "you"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* LIVE badge */}
          <div className="border-2 border-black px-2.5 py-1" style={{ background: PINK }}>
            <span className="text-[9px] font-black text-white tracking-widest uppercase">LIVE</span>
          </div>

          {/* Bell button */}
          {user?.fid && (
            <button
              onClick={() => { setShowNotifs(true); setNotifCount(0); }}
              className="w-9 h-9 border-2 border-black flex items-center justify-center active:translate-y-0.5 transition-none"
              style={{ boxShadow: "2px 2px 0 black", background: "white" }}
            >
              <IconBell hasDot={notifCount > 0} />
            </button>
          )}
        </div>
      </header>

      {/* ── TAB CONTENT ── */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeTab === "feed"        && <PulseFeedTab />}
        {activeTab === "validate"    && <ValidateTab />}
        {activeTab === "leaderboard" && <LeaderboardTab />}
        {activeTab === "profile"     && <ProfileTab />}
        {activeTab === "submit"      && <SubmitTab />}
        {activeTab === "agent"       && <AgentTab />}
      </main>

      {/* ── BOTTOM NAV ── */}
      <nav className="shrink-0 bg-white border-t-4 border-black flex items-stretch">
        {NAV_ITEMS.map((item, i) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="flex-1 flex flex-col items-center justify-center py-2 min-h-[56px] relative transition-none active:opacity-80"
              style={{
                background: active ? PINK : "white",
                borderRight: i < NAV_ITEMS.length - 1 ? "2px solid black" : "none",
                fontFamily: FONT,
              }}
            >
              {/* Active — thick top bar in black */}
              {active && <div className="absolute top-0 inset-x-0 h-1 bg-black" />}

              <item.Icon active={active} />

              <span className="text-[8px] font-black tracking-wider uppercase mt-0.5"
                    style={{ color: active ? "white" : "black" }}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ── NOTIFICATION PANEL ── */}
      {showNotifs && user?.fid && (
        <NotificationPanel fid={user.fid} onClose={() => setShowNotifs(false)} />
      )}
    </div>
  );
}
