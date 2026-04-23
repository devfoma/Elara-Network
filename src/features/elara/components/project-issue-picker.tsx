"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { getCuratedProjects, refreshProjectIssues } from "@/db/actions/project-actions";
import type { Project, ProjectIssue } from "@/features/elara/types";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

type DifficultyFilter = "all" | "beginner" | "intermediate" | "advanced";

const DIFF_OPTIONS: { value: DifficultyFilter; label: string; accent: string }[] = [
  { value: "all",          label: "ALL",          accent: "black" },
  { value: "beginner",     label: "BEGINNER",     accent: "#16a34a" },
  { value: "intermediate", label: "INTERMEDIATE", accent: "#f59e0b" },
  { value: "advanced",     label: "ADVANCED",     accent: PINK },
];

function diffAccent(d: ProjectIssue["difficulty"]) {
  return { beginner: "#16a34a", intermediate: "#f59e0b", advanced: PINK }[d];
}

// ---- IssueRow ----
interface IssueRowProps {
  issue: ProjectIssue;
  project: Project;
  isLast: boolean;
  onSelect: (project: Project, issue: ProjectIssue) => void;
}

function IssueRow({ issue, project, isLast, onSelect }: IssueRowProps) {
  return (
    <button onClick={() => onSelect(project, issue)}
            className={`w-full text-left px-3 py-3 flex items-start gap-2.5 min-h-[56px] ${!isLast ? "border-b-2 border-black" : ""}`}
            style={{ background: "white", fontFamily: FONT }}>
      <span className="text-black/30 font-black text-sm mt-0.5 shrink-0">⬡</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-black leading-snug line-clamp-2 mb-1">
          #{issue.number} — {issue.title}
        </p>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[9px] font-black border border-black px-1.5 py-0.5 uppercase"
                style={{ color: diffAccent(issue.difficulty) }}>
            {issue.difficulty}
          </span>
          {issue.labels.slice(0, 2).map((l) => (
            <span key={l} className="text-[9px] font-bold border border-black/20 px-1.5 py-0.5 text-black/50 uppercase">
              {l}
            </span>
          ))}
        </div>
      </div>
      <a href={issue.url} target="_blank" rel="noopener noreferrer"
         onClick={(e) => e.stopPropagation()}
         className="text-[10px] font-black shrink-0 min-w-[36px] flex items-center justify-center"
         style={{ color: PINK }}>↗</a>
    </button>
  );
}

// ---- ProjectRow ----
interface ProjectRowProps {
  project: Project;
  filteredIssues: ProjectIssue[];
  isExpanded: boolean;
  isRefreshing: boolean;
  onToggle: () => void;
  onRefresh: () => void;
  onSelect: (project: Project, issue: ProjectIssue) => void;
}

function ProjectRow({ project, filteredIssues, isExpanded, isRefreshing, onToggle, onRefresh, onSelect }: ProjectRowProps) {
  return (
    <div className="border-2 border-black" style={{ boxShadow: "4px 4px 0 black" }}>
      <button onClick={onToggle}
              className="w-full flex items-center gap-3 p-3 text-left min-h-[60px]"
              style={{ background: isExpanded ? "black" : "white", fontFamily: FONT }}>
        <img src={project.ownerPfp ?? `https://api.dicebear.com/7.x/shapes/svg?seed=${project.id}`}
             alt={project.name}
             className="w-10 h-10 border-2 border-black object-cover shrink-0"
             style={{ borderColor: isExpanded ? "white" : "black" }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className={`text-sm font-black truncate uppercase ${isExpanded ? "text-white" : "text-black"}`}>
              {project.name}
            </p>
            <span className="text-[8px] font-black px-1.5 py-0.5 shrink-0 uppercase"
                  style={{ background: PINK, color: "white" }}>FEATURED</span>
          </div>
          <div className={`flex items-center gap-3 text-[10px] font-bold ${isExpanded ? "text-white/50" : "text-black/40"}`}>
            <span>★ {project.stars >= 1000 ? `${(project.stars / 1000).toFixed(1)}k` : project.stars}</span>
            <span>⬡ {project.openIssues} OPEN</span>
            {project.tags.slice(0, 2).map((t) => (
              <span key={t} className="uppercase">{t}</span>
            ))}
          </div>
        </div>
        <span className={`font-black text-lg shrink-0 ${isExpanded ? "text-white" : "text-black"}`}>
          {isExpanded ? "▲" : "▼"}
        </span>
      </button>

      {isExpanded && (
        <div className="border-t-2 border-black">
          {/* Refresh row */}
          <div className="flex items-center justify-between px-3 py-2 border-b-2 border-black"
               style={{ background: "#fafafa" }}>
            <span className="text-[9px] font-black text-black/40 uppercase">
              {filteredIssues.length} ISSUE{filteredIssues.length !== 1 ? "S" : ""} SHOWN
            </span>
            <button onClick={(e) => { e.stopPropagation(); onRefresh(); }} disabled={isRefreshing}
                    className="text-[9px] font-black uppercase tracking-wider disabled:opacity-40"
                    style={{ color: PINK, fontFamily: FONT }}>
              {isRefreshing ? "SYNCING..." : "↻ SYNC FROM GITHUB"}
            </button>
          </div>

          {filteredIssues.length === 0 ? (
            <p className="text-xs font-bold text-black/40 uppercase text-center py-4">
              {isRefreshing ? "FETCHING LATEST ISSUES..." : "NO ISSUES MATCH THE FILTER"}
            </p>
          ) : (
            filteredIssues.map((issue, idx) => (
              <IssueRow key={issue.number} issue={issue} project={project}
                        isLast={idx === filteredIssues.length - 1} onSelect={onSelect} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ---- Main ----
interface ProjectIssuePickerProps {
  onSelect: (project: Project, issue: ProjectIssue) => void;
}

export function ProjectIssuePicker({ onSelect }: ProjectIssuePickerProps) {
  const [projects, setProjects]       = useState<Project[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [difficulty, setDifficulty]   = useState<DifficultyFilter>("all");
  const [expandedId, setExpandedId]   = useState<string>("");
  const [refreshing, setRefreshing]   = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const data = await getCuratedProjects();
      setProjects(data);
      if (data.length > 0 && !expandedId) setExpandedId(data[0].id);
    } catch { /* fallback */ }
    finally { setLoading(false); }
  }, [expandedId]);

  useEffect(() => { loadProjects(); }, []);

  async function handleRefresh(projectId: string) {
    setRefreshing(projectId);
    try {
      const fresh = await refreshProjectIssues(projectId);
      setProjects((prev) => prev.map((p) => p.id === projectId ? { ...p, issues: fresh, openIssues: fresh.length } : p));
    } catch { /* ignore */ }
    finally { setRefreshing(null); }
  }

  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase().trim();
    return projects.map((project) => ({
      project,
      issues: (project.issues ?? []).filter((issue) => {
        const matchesDiff = difficulty === "all" || issue.difficulty === difficulty;
        const matchesQ = !q || issue.title.toLowerCase().includes(q) || project.name.toLowerCase().includes(q);
        return matchesDiff && matchesQ;
      }),
    }));
  }, [projects, search, difficulty]);

  if (loading) {
    return (
      <div className="space-y-3" style={{ fontFamily: FONT }}>
        <div className="border-2 border-black h-11 animate-pulse" style={{ boxShadow: "3px 3px 0 black" }} />
        <div className="border-2 border-black p-4 animate-pulse" style={{ boxShadow: "3px 3px 0 black" }}>
          <div className="flex gap-3">
            <div className="w-10 h-10 border-2 border-black/20 bg-black/5" />
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-black/10 w-1/3" />
              <div className="h-2 bg-black/5 w-1/2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" style={{ fontFamily: FONT }}>
      {/* Search */}
      <input type="text" placeholder="SEARCH ISSUES..." value={search} onChange={(e) => setSearch(e.target.value)}
             className="w-full border-2 border-black px-3 py-3 text-xs font-black text-black uppercase tracking-wider bg-white focus:outline-none min-h-[44px]"
             style={{ boxShadow: "3px 3px 0 black", fontFamily: FONT }} />

      {/* Difficulty filter chips */}
      <div className="flex gap-2 flex-wrap">
        {DIFF_OPTIONS.map(({ value, label, accent }) => (
          <button key={value} onClick={() => setDifficulty(value)}
                  className="text-[9px] font-black border-2 border-black px-2.5 py-1.5 uppercase tracking-wider min-h-[32px] active:translate-y-0.5 transition-none"
                  style={{
                    background: difficulty === value ? accent : "white",
                    color: difficulty === value ? "white" : "black",
                    boxShadow: difficulty === value ? "none" : "2px 2px 0 black",
                    fontFamily: FONT,
                  }}>
            {label}
          </button>
        ))}
      </div>

      {/* Project list */}
      {filteredProjects.length === 0 ? (
        <div className="border-2 border-black border-dashed py-12 text-center">
          <p className="text-sm font-black text-black uppercase">NO RESULTS</p>
          <p className="text-xs font-bold text-black/40 mt-1">Try a different filter.</p>
        </div>
      ) : (
        filteredProjects.map(({ project, issues }) => (
          <ProjectRow key={project.id} project={project} filteredIssues={issues}
                      isExpanded={expandedId === project.id} isRefreshing={refreshing === project.id}
                      onToggle={() => setExpandedId(expandedId === project.id ? "" : project.id)}
                      onRefresh={() => handleRefresh(project.id)} onSelect={onSelect} />
        ))
      )}
    </div>
  );
}
