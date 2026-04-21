"use client";

import type { Project } from "@/features/elara/types";
import { getTagColor, formatCount } from "@/features/elara/constants";

function StarIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function ForkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <circle cx="18" cy="6" r="3" />
      <path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9" />
      <path d="M12 12v3" />
    </svg>
  );
}

function statusColor(status: Project["status"]): string {
  switch (status) {
    case "new_release": return "text-[#2d7a4a] bg-[#e8f8ed]";
    case "trending": return "text-[#7a4f2d] bg-[#f8f0e8]";
    case "beta": return "text-[#2d5a8a] bg-[#e8f0f8]";
    case "stable": return "text-[#5a3e9b] bg-[#ede8f8]";
  }
}

interface ProjectCardProps {
  project: Project;
  featured?: boolean;
}

export function ProjectCard({ project, featured = false }: ProjectCardProps) {
  if (featured) {
    return (
      <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-5">
        <p className="text-xs font-bold tracking-widest text-[#6b4fa0] mb-1 uppercase">
          Project Spotlight
        </p>
        <h2 className="text-2xl font-black text-[#1a1a2e] mb-2 leading-tight">
          {project.name}
        </h2>
        <p className="text-sm italic text-[#5a5a6e] leading-relaxed mb-4">
          {project.description}
        </p>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${getTagColor(tag)}`}
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-4 mb-5 text-sm text-[#5a5a6e]">
          <span className="flex items-center gap-1">
            <StarIcon />
            {formatCount(project.stars)}
          </span>
          <span className="flex items-center gap-1">
            <ForkIcon />
            {project.forks}
          </span>
        </div>
        <button className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#7b5fb5] to-[#5a4080] text-white font-semibold text-sm mb-3 active:scale-[0.98] transition-transform min-h-[44px]">
          Explore Repository
        </button>
        <button className="w-full py-3.5 rounded-full bg-[#ede8f8] text-[#6b4fa0] font-semibold text-sm active:scale-[0.98] transition-transform min-h-[44px]">
          Connect to Stack
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
      <div className="flex flex-wrap gap-1.5 mb-2 items-start">
        {project.tags.map((tag) => (
          <span
            key={tag}
            className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${getTagColor(tag)}`}
          >
            {tag}
          </span>
        ))}
        <button className="ml-auto text-[#c4b8d8] active:scale-95 transition-transform min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2 -mt-1">
          <StarIcon />
        </button>
      </div>
      <h3 className="text-base font-black text-[#1a1a2e] mb-1">{project.name}</h3>
      <p className="text-xs text-[#5a5a6e] leading-relaxed mb-3 line-clamp-3">
        {project.description}
      </p>
      <div className="flex items-center justify-between">
        <span
          className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${statusColor(project.status)}`}
        >
          {project.statusLabel}
        </span>
        <button className="text-[#6b4fa0] text-xs font-semibold flex items-center gap-1 min-h-[44px] active:opacity-70 transition-opacity">
          View
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
