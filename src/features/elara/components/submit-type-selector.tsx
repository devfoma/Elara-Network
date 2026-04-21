"use client";

import type { ContributionType } from "@/features/elara/types";

interface ContributionTypeOption {
  value: ContributionType;
  label: string;
  desc: string;
  icon: React.ReactNode;
}

const CONTRIBUTION_TYPES: ContributionTypeOption[] = [
  {
    value: "pull_request",
    label: "Pull Request",
    desc: "Merged or open PR",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="18" r="3" />
        <circle cx="6" cy="6" r="3" />
        <path d="M13 6h3a2 2 0 0 1 2 2v7" />
        <path d="M6 9v12" />
      </svg>
    ),
  },
  {
    value: "commit",
    label: "Commit",
    desc: "Significant commit",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <line x1="1.05" y1="12" x2="7" y2="12" />
        <line x1="17.01" y1="12" x2="22.96" y2="12" />
      </svg>
    ),
  },
  {
    value: "issue",
    label: "Issue",
    desc: "Filed or resolved",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
  },
  {
    value: "review",
    label: "Code Review",
    desc: "Technical review",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
];

interface SubmitTypeSelectorProps {
  value: ContributionType;
  onChange: (type: ContributionType) => void;
}

export function SubmitTypeSelector({ value, onChange }: SubmitTypeSelectorProps) {
  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
      <p className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase mb-3">
        Contribution Type
      </p>
      <div className="grid grid-cols-2 gap-2">
        {CONTRIBUTION_TYPES.map((t) => (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={`flex flex-col items-start p-3 rounded-xl border-2 transition-all min-h-[72px] active:scale-95 ${
              value === t.value
                ? "border-[#6b4fa0] bg-[#f8f5ff]"
                : "border-[#f0edf8] bg-[#faf9fc]"
            }`}
          >
            <span
              className={`mb-1 ${
                value === t.value ? "text-[#6b4fa0]" : "text-[#b0b0c0]"
              }`}
            >
              {t.icon}
            </span>
            <span
              className={`text-xs font-bold block ${
                value === t.value ? "text-[#6b4fa0]" : "text-[#2d2d3a]"
              }`}
            >
              {t.label}
            </span>
            <span className="text-[10px] text-[#8a8a9a]">{t.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
