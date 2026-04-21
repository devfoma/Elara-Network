"use client";

import { useState, useEffect, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { getGithubConnection } from "@/db/actions/github-actions";

// ---- Icons ----

function GithubIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

// ---- Language dot colors ----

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

// ---- Stat pill ----

function StatPill({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex-1 bg-[#f8f6fc] rounded-xl p-3 text-center">
      <p className="text-base font-black text-[#6b4fa0]">{value}</p>
      <p className="text-[9px] font-bold tracking-widest text-[#8a8a9a] uppercase">{label}</p>
    </div>
  );
}

function formatK(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

// ---- Types ----

interface GithubData {
  githubUsername: string;
  avatarUrl: string;
  publicRepos: number;
  followers: number;
  totalCommits: number;
  totalPrs: number;
  totalIssues: number;
  topLanguages: string[];
  pinnedRepos: {
    name: string;
    url: string;
    description: string;
    stars: number;
    language: string;
  }[];
}

// ---- Connected view ----

function ConnectedCard({ data, onResync }: { data: GithubData; onResync: () => void }) {
  return (
    <div className="mx-4 mb-4 bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-[#f0edf8]">
        <div className="flex items-center gap-2.5">
          <img
            src={data.avatarUrl}
            alt={data.githubUsername}
            className="w-9 h-9 rounded-xl object-cover border border-[#e8e0f4]"
          />
          <div>
            <p className="text-sm font-black text-[#1a1a2e] leading-tight">
              @{data.githubUsername}
            </p>
            <p className="text-[10px] text-[#8a8a9a]">GitHub Connected</p>
          </div>
        </div>
        <button
          onClick={onResync}
          className="flex items-center gap-1.5 text-[10px] font-bold text-[#6b4fa0] bg-[#f0edf8] px-3 py-1.5 rounded-full min-h-[32px] active:scale-95 transition-transform"
        >
          <RefreshIcon />
          Resync
        </button>
      </div>

      {/* Stats */}
      <div className="p-4">
        <div className="flex gap-2 mb-4">
          <StatPill value={formatK(data.totalCommits)} label="Commits" />
          <StatPill value={formatK(data.totalPrs)} label="PRs" />
          <StatPill value={formatK(data.totalIssues)} label="Issues" />
          <StatPill value={data.publicRepos} label="Repos" />
        </div>

        {/* Top languages */}
        {data.topLanguages.length > 0 && (
          <div className="mb-4">
            <p className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase mb-2">
              Top Languages
            </p>
            <div className="flex flex-wrap gap-2">
              {data.topLanguages.map((lang) => (
                <span
                  key={lang}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#2d2d3a] bg-[#f8f6fc] px-2.5 py-1 rounded-full"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: langColor(lang) }}
                  />
                  {lang}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Top repos */}
        {data.pinnedRepos.length > 0 && (
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase mb-2">
              Top Repositories
            </p>
            <div className="space-y-2">
              {data.pinnedRepos.map((repo) => (
                <a
                  key={repo.name}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 bg-[#f8f6fc] rounded-xl p-3 active:bg-[#ede8f8] transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <CodeIcon />
                      <p className="text-xs font-bold text-[#2d2d3a] truncate">{repo.name}</p>
                    </div>
                    {repo.description && (
                      <p className="text-[10px] text-[#8a8a9a] line-clamp-1">
                        {repo.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5">
                      {repo.language && (
                        <span className="flex items-center gap-1 text-[10px] text-[#8a8a9a]">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: langColor(repo.language) }}
                          />
                          {repo.language}
                        </span>
                      )}
                      <span className="flex items-center gap-0.5 text-[10px] text-[#8a8a9a]">
                        <StarIcon />
                        {formatK(repo.stars)}
                      </span>
                    </div>
                  </div>
                  <span className="text-[#c4b8d8] shrink-0 mt-1">
                    <ExternalLinkIcon />
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Disconnected view ----

function DisconnectCard({ fid }: { fid: number }) {
  const [connecting, setConnecting] = useState(false);
  const isConfigured = !!process.env.NEXT_PUBLIC_GITHUB_CONFIGURED;

  function handleConnect() {
    if (!isConfigured) return;
    setConnecting(true);
    window.location.href = `/api/github/connect?fid=${fid}`;
  }

  return (
    <div className="mx-4 mb-4 bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-[#1a1a2e] flex items-center justify-center text-white shrink-0">
          <GithubIcon />
        </div>
        <div>
          <p className="text-sm font-black text-[#1a1a2e]">Connect GitHub</p>
          <p className="text-xs text-[#5a5a6e] leading-relaxed mt-0.5">
            Show your real contribution stats — commits, PRs, and top repos — right on your profile.
          </p>
        </div>
      </div>

      {isConfigured ? (
        <button
          onClick={handleConnect}
          disabled={connecting}
          className="w-full py-3.5 rounded-full bg-[#1a1a2e] text-white font-bold text-sm min-h-[44px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          {connecting ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              Redirecting...
            </>
          ) : (
            <>
              <GithubIcon />
              Connect GitHub Account
            </>
          )}
        </button>
      ) : (
        <div className="bg-[#f8f5ff] rounded-xl p-3 border border-[#e8e0f4]">
          <p className="text-xs text-[#6b4fa0] font-semibold">
            GitHub OAuth not configured yet.
          </p>
          <p className="text-[10px] text-[#8a8a9a] mt-1 leading-relaxed">
            Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to enable this feature.
          </p>
        </div>
      )}
    </div>
  );
}

// ---- Main export ----

interface GithubConnectCardProps {
  fid: number;
}

export function GithubConnectCard({ fid }: GithubConnectCardProps) {
  const { data: user } = useFarcasterUser();
  const [githubData, setGithubData] = useState<GithubData | null>(null);
  const [loading, setLoading] = useState(true);

  const activeFid = fid || user?.fid || 0;

  const load = useCallback(async () => {
    if (!activeFid) { setLoading(false); return; }
    try {
      const data = await getGithubConnection(activeFid);
      setGithubData(data);
    } catch {
      setGithubData(null);
    } finally {
      setLoading(false);
    }
  }, [activeFid]);

  useEffect(() => {
    // Check for ?github_connected=1 to trigger reload after OAuth
    const params = new URLSearchParams(window.location.search);
    if (params.get("github_connected") === "1") {
      const url = new URL(window.location.href);
      url.searchParams.delete("github_connected");
      window.history.replaceState({}, "", url.toString());
    }
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="mx-4 mb-4 bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4 animate-pulse">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#ede8f8]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-[#ede8f8] rounded w-1/3" />
            <div className="h-2.5 bg-[#f4f0fc] rounded w-1/2" />
          </div>
        </div>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex-1 h-14 bg-[#f4f0fc] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (githubData) {
    return <ConnectedCard data={githubData} onResync={() => { setLoading(true); load(); }} />;
  }

  if (!activeFid) return null;

  return <DisconnectCard fid={activeFid} />;
}
