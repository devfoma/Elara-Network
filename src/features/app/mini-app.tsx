"use client";

import { useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { PulseFeedTab } from "@/features/elara/tabs/pulse-feed-tab";
import { ProjectsTab } from "@/features/elara/tabs/projects-tab";
import { ProfileTab } from "@/features/elara/tabs/profile-tab";
import { SubmitTab } from "@/features/elara/tabs/submit-tab";
import { ValidateTab } from "@/features/elara/tabs/validate-tab";
import { LeaderboardTab } from "@/features/elara/tabs/leaderboard-tab";
import { NavItem } from "@/features/elara/components/nav-item";
import type { ActiveTab } from "@/features/elara/types";

function FeedIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h16M4 12h16M4 18h10" />
      <circle cx="20" cy="18" r="2" />
    </svg>
  );
}

function ValidateIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

function LeaderboardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="12" width="4" height="9" rx="1" />
      <rect x="10" y="7" width="4" height="14" rx="1" />
      <rect x="17" y="3" width="4" height="18" rx="1" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function SubmitIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function ElaraLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: "feed", label: "Feed", icon: <FeedIcon /> },
  { id: "validate", label: "Review", icon: <ValidateIcon /> },
  { id: "leaderboard", label: "Board", icon: <LeaderboardIcon /> },
  { id: "profile", label: "Profile", icon: <ProfileIcon /> },
  { id: "submit", label: "Submit", icon: <SubmitIcon /> },
];

export function MiniApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("feed");
  const { data: user } = useFarcasterUser();

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[#f0eef8]">
      {/* Top header */}
      <header className="shrink-0 bg-white/80 backdrop-blur-md border-b border-[#e8e4f0] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {user?.pfpUrl ? (
            <img
              src={user.pfpUrl}
              alt={user.displayName ?? "You"}
              className="w-8 h-8 rounded-full object-cover border-2 border-[#ede8f8] bg-[#ede8f8]"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#ede8f8] flex items-center justify-center text-[#6b4fa0]">
              <ElaraLogo />
            </div>
          )}
          <span className="text-sm font-black text-[#6b4fa0] tracking-tight">
            Elara Network
          </span>
        </div>
        <button className="w-10 h-10 flex items-center justify-center text-[#8a8a9a] active:scale-95 transition-transform relative">
          <BellIcon />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#6b4fa0]" />
        </button>
      </header>

      {/* Tab content */}
      <main className="flex-1 flex flex-col min-h-0">
        {activeTab === "feed" && <PulseFeedTab />}
        {activeTab === "validate" && <ValidateTab />}
        {activeTab === "leaderboard" && <LeaderboardTab />}
        {activeTab === "profile" && <ProfileTab />}
        {activeTab === "submit" && <SubmitTab />}
      </main>

      {/* Bottom nav */}
      <nav className="shrink-0 bg-white border-t border-[#e8e4f0] flex items-center px-1 safe-area-inset-bottom">
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            active={activeTab === item.id}
            onClick={() => setActiveTab(item.id)}
          />
        ))}
      </nav>
    </div>
  );
}
