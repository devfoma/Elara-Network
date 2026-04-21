"use client";

import { useState, useMemo } from "react";
import { MOCK_PROJECTS } from "@/features/elara/data/mock-data";
import type { Project, ProjectIssue } from "@/features/elara/types";
import { getTagColor } from "@/features/elara/constants";

// ---- Icons ----

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IssueIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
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

// ---- Helpers ----

type DifficultyFilter = "all" | "beginner" | "intermediate" | "advanced";

function difficultyStyle(d: ProjectIssue["difficulty"]): string {
  switch (d) {
    case "beginner":     return "bg-emerald-50 text-emerald-600";
    case "intermediate": return "bg-amber-50 text-amber-600";
    case "advanced":     return "bg-red-50 text-red-500";
  }
}

const DIFFICULTY_OPTIONS: { value: DifficultyFilter; label: string }[] = [
  { value: "all",          label: "All" },
  { value: "beginner",     label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced",     label: "Advanced" },
];

// Collect all unique tags across all projects for the tag filter
const ALL_TAGS = Array.from(
  new Set(MOCK_PROJECTS.flatMap((p) => p.tags))
).sort();

// ---- Sub-components ----

interface IssueRowProps {
  issue: ProjectIssue;
  project: Project;
  isLast: boolean;
  onSelect: (project: Project, issue: ProjectIssue) => void;
}

function IssueRow({ issue, project, isLast, onSelect }: IssueRowProps) {
  return (
    <button
      onClick={() => onSelect(project, issue)}
      className={`w-full text-left px-4 py-3 flex items-start gap-3 active:bg-[#f8f5ff] transition-colors min-h-[60px] ${
        !isLast ? "border-b border-[#f8f5ff]" : ""
      }`}
    >
      <span className="text-[#8a8a9a] mt-0.5 shrink-0"><IssueIcon /></span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-[#2d2d3a] leading-snug line-clamp-2 mb-1.5">
          #{issue.number} — {issue.title}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${difficultyStyle(issue.difficulty)}`}>
            {issue.difficulty}
          </span>
          {issue.labels.slice(0, 2).map((l) => (
            <span key={l} className="text-[9px] text-[#8a8a9a] bg-[#f4f0fc] px-2 py-0.5 rounded-full">
              {l}
            </span>
          ))}
        </div>
      </div>
      <a
        href={issue.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="text-[#c4b8d8] shrink-0 mt-1 min-w-[36px] flex items-center justify-center active:text-[#6b4fa0]"
      >
        <ExternalLinkIcon />
      </a>
    </button>
  );
}

interface ProjectRowProps {
  project: Project;
  filteredIssues: ProjectIssue[];
  isExpanded: boolean;
  onToggle: () => void;
  onSelect: (project: Project, issue: ProjectIssue) => void;
}

function ProjectRow({ project, filteredIssues, isExpanded, onToggle, onSelect }: ProjectRowProps) {
  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.06)] overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-4 text-left active:bg-[#f8f5ff] transition-colors min-h-[64px]"
      >
        <img
          src={project.ownerPfp ?? `https://api.dicebear.com/7.x/shapes/svg?seed=${project.id}`}
          alt={project.name}
          className="w-10 h-10 rounded-xl object-cover bg-[#ede8f8] border border-[#f0edf8] shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <p className="text-sm font-black text-[#1a1a2e]">{project.name}</p>
            {project.id === "p0" && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#6b4fa0] text-white tracking-wide">
                FEATURED
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[10px] text-[#8a8a9a]">
            <span className="flex items-center gap-0.5">
              <StarIcon />
              {project.stars >= 1000 ? `${(project.stars / 1000).toFixed(1)}k` : project.stars}
            </span>
            <span className="flex items-center gap-0.5">
              <IssueIcon />
              {filteredIssues.length} issue{filteredIssues.length !== 1 ? "s" : ""}
            </span>
            <div className="flex gap-1">
              {project.tags.slice(0, 2).map((t) => (
                <span key={t} className={`px-1.5 py-0.5 rounded-full font-bold ${getTagColor(t)}`}>{t}</span>
              ))}
            </div>
          </div>
        </div>
        <span className="text-[#c4b8d8] shrink-0">
          {isExpanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-[#f0edf8]">
          {filteredIssues.length === 0 ? (
            <p className="text-xs text-[#8a8a9a] px-4 py-4 text-center">
              No issues match the current filter.
            </p>
          ) : (
            filteredIssues.map((issue, idx) => (
              <IssueRow
                key={issue.number}
                issue={issue}
                project={project}
                isLast={idx === filteredIssues.length - 1}
                onSelect={onSelect}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ---- Main component ----

interface ProjectIssuePickerProps {
  onSelect: (project: Project, issue: ProjectIssue) => void;
}

export function ProjectIssuePicker({ onSelect }: ProjectIssuePickerProps) {
  const [search, setSearch]           = useState("");
  const [difficulty, setDifficulty]   = useState<DifficultyFilter>("all");
  const [tagFilter, setTagFilter]     = useState<string>("all");
  const [expandedId, setExpandedId]   = useState<string>(MOCK_PROJECTS[0].id);
  const [showFilters, setShowFilters] = useState(false);

  // Compute per-project filtered issue lists
  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase().trim();
    return MOCK_PROJECTS
      .map((project) => {
        const issues = project.issues.filter((issue) => {
          const matchesDifficulty = difficulty === "all" || issue.difficulty === difficulty;
          const matchesTag = tagFilter === "all" || project.tags.includes(tagFilter);
          const matchesSearch =
            !q ||
            issue.title.toLowerCase().includes(q) ||
            project.name.toLowerCase().includes(q) ||
            issue.labels.some((l) => l.toLowerCase().includes(q));
          return matchesDifficulty && matchesTag && matchesSearch;
        });
        return { project, issues };
      })
      .filter(({ issues, project }) =>
        issues.length > 0 ||
        (!search && difficulty === "all" && tagFilter === "all") ||
        project.name.toLowerCase().includes(search.toLowerCase())
      );
  }, [search, difficulty, tagFilter]);

  const activeFilterCount =
    (difficulty !== "all" ? 1 : 0) + (tagFilter !== "all" ? 1 : 0);

  return (
    <div className="space-y-3">
      {/* Search bar */}
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#b0b0c0]">
          <SearchIcon />
        </span>
        <input
          type="text"
          placeholder="Search projects or issues..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border-0 rounded-2xl shadow-[0_2px_8px_rgba(107,79,160,0.06)] pl-9 pr-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/20 min-h-[44px]"
        />
      </div>

      {/* Filter toggle */}
      <button
        onClick={() => setShowFilters((v) => !v)}
        className="flex items-center gap-2 text-xs font-bold text-[#6b4fa0] bg-white rounded-2xl shadow-[0_2px_8px_rgba(107,79,160,0.06)] px-4 py-2.5 active:scale-95 transition-transform min-h-[40px]"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="12" y1="18" x2="12" y2="18" />
        </svg>
        Filters
        {activeFilterCount > 0 && (
          <span className="w-4 h-4 rounded-full bg-[#6b4fa0] text-white text-[9px] flex items-center justify-center font-black">
            {activeFilterCount}
          </span>
        )}
        <span className="ml-auto text-[#c4b8d8]">
          {showFilters ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </span>
      </button>

      {/* Filter panel */}
      {showFilters && (
        <div className="bg-white rounded-2xl shadow-[0_2px_8px_rgba(107,79,160,0.06)] p-4 space-y-4">
          {/* Difficulty */}
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase mb-2">Difficulty</p>
            <div className="flex gap-2 flex-wrap">
              {DIFFICULTY_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setDifficulty(value)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all min-h-[32px] active:scale-95 ${
                    difficulty === value
                      ? "bg-[#6b4fa0] text-white"
                      : "bg-[#f4f0fc] text-[#6b4fa0]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Tag / tech stack */}
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase mb-2">Tech Stack</p>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setTagFilter("all")}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all min-h-[32px] active:scale-95 ${
                  tagFilter === "all" ? "bg-[#6b4fa0] text-white" : "bg-[#f4f0fc] text-[#6b4fa0]"
                }`}
              >
                All
              </button>
              {ALL_TAGS.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setTagFilter(tag === tagFilter ? "all" : tag)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all min-h-[32px] active:scale-95 ${
                    tagFilter === tag
                      ? "bg-[#6b4fa0] text-white"
                      : `${getTagColor(tag)}`
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Clear */}
          {activeFilterCount > 0 && (
            <button
              onClick={() => { setDifficulty("all"); setTagFilter("all"); }}
              className="text-xs font-semibold text-red-400 active:opacity-70 min-h-[32px]"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Project + issue list */}
      {filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm font-bold text-[#2d2d3a]">No results</p>
          <p className="text-xs text-[#8a8a9a] mt-1">Try a different search or filter combination.</p>
        </div>
      ) : (
        filteredProjects.map(({ project, issues }) => (
          <ProjectRow
            key={project.id}
            project={project}
            filteredIssues={issues}
            isExpanded={expandedId === project.id}
            onToggle={() => setExpandedId(expandedId === project.id ? "" : project.id)}
            onSelect={onSelect}
          />
        ))
      )}
    </div>
  );
}
