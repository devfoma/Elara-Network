import type { ContributionType } from "@/features/elara/types";

// Shared tag color palette used across contribution and project cards
export const TAG_COLORS: Record<string, string> = {
  RUST: "bg-[#fce8e8] text-[#9b4040]",
  WASM: "bg-[#e8edf8] text-[#404a9b]",
  "UI/UX": "bg-[#ede8f8] text-[#5a3e9b]",
  REFACTOR: "bg-[#fce8e8] text-[#9b4040]",
  SOLIDITY: "bg-[#e8f0f8] text-[#2d5a8a]",
  DEFI: "bg-[#e8f8ed] text-[#2d7a4a]",
  DOCS: "bg-[#f8f0e8] text-[#8a5a2d]",
  "C++": "bg-[#fce8e8] text-[#9b4040]",
  PYTHON: "bg-[#e8f0f8] text-[#2d5a8a]",
  LLM: "bg-[#ede8f8] text-[#5a3e9b]",
  TYPESCRIPT: "bg-[#e8edf8] text-[#404a9b]",
  REACT: "bg-[#e8f8f8] text-[#2d7a7a]",
  "APACHE 2.0": "bg-[#f0f8e8] text-[#4a7a2d]",
};

export function getTagColor(tag: string): string {
  return TAG_COLORS[tag] ?? "bg-[#ede8f8] text-[#5a3e9b]";
}

// Contribution type metadata
export const CONTRIBUTION_TYPE_META: Record<
  ContributionType,
  { label: string; actionLabel: string }
> = {
  pull_request: { label: "Pull Request", actionLabel: "pushed to" },
  commit: { label: "Commit", actionLabel: "deployed to" },
  issue: { label: "Issue", actionLabel: "opened issue in" },
  review: { label: "Code Review", actionLabel: "reviewed" },
};

// Relative time formatter
export function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// Number formatter (1200 -> "1.2k")
export function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}
