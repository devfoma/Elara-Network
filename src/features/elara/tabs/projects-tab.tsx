"use client";

import { useState } from "react";
import { ProjectCard } from "@/features/elara/components/project-card";
import { MOCK_PROJECTS } from "@/features/elara/data/mock-data";

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="8" y1="12" x2="16" y2="12" />
      <line x1="12" y1="18" x2="12" y2="18" />
    </svg>
  );
}

function SparkleMarkIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

export function ProjectsTab() {
  const [search, setSearch] = useState("");

  const filtered = MOCK_PROJECTS.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
  );

  const [featured, ...rest] = filtered;

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="px-4 pt-5 pb-4">
        <h1 className="text-2xl font-black text-[#1a1a2e] leading-tight mb-1">
          The Curated{" "}
          <span className="italic text-[#6b4fa0]">Developer Atelier</span>
        </h1>
        <p className="text-xs text-[#5a5a6e]">
          Explore high-art engineering. Each repository listed here represents a
          commitment to technical precision and aesthetic clarity.
        </p>
      </div>

      {/* Search */}
      <div className="px-4 mb-3">
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b0b0c0]">
            <SearchIcon />
          </span>
          <input
            type="text"
            placeholder="Search project repository..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#f0edf8] border-0 rounded-2xl pl-10 pr-4 py-3.5 text-sm text-[#2d2d3a] placeholder:text-[#b0b0c0] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 min-h-[44px]"
          />
        </div>
      </div>

      {/* Refine button */}
      <div className="px-4 mb-4">
        <button className="w-full py-3 rounded-2xl bg-[#ede8f8] text-[#6b4fa0] font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform min-h-[44px]">
          <FilterIcon />
          Refine
        </button>
      </div>

      {/* Projects list */}
      <div className="px-4 pb-24 space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-[#8a8a9a]">
            <SparkleMarkIcon />
            <p className="text-sm font-semibold text-[#2d2d3a] mt-3">No projects found</p>
            <p className="text-xs mt-1">Try a different search term</p>
          </div>
        ) : (
          <>
            {featured && <ProjectCard project={featured} featured />}
            {rest.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
            <button className="w-full py-4 rounded-2xl bg-[#ede8f8] text-[#6b4fa0] font-semibold text-sm active:scale-[0.98] transition-transform min-h-[44px]">
              Load Archive
            </button>
            <p className="text-center text-[10px] tracking-widest text-[#b0b0c0] uppercase py-2">
              End of Curated Selection
            </p>
          </>
        )}
      </div>
    </div>
  );
}
