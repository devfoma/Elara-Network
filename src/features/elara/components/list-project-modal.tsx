"use client";

import { useState } from "react";

function XIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

type ListState = "idle" | "submitting" | "success";

interface ListProjectModalProps {
  onClose: () => void;
}

export function ListProjectModal({ onClose }: ListProjectModalProps) {
  const [repoUrl, setRepoUrl] = useState("");
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");
  const [listState, setListState] = useState<ListState>("idle");

  const isValid =
    repoUrl.trim().startsWith("https://") &&
    (repoUrl.includes("github.com") || repoUrl.includes("gitlab.com")) &&
    projectName.trim().length >= 2 &&
    description.trim().length >= 20;

  async function handleSubmit() {
    if (!isValid || listState === "submitting") return;
    setListState("submitting");
    // Simulate submission — real impl would write to DB / send notification
    await new Promise((r) => setTimeout(r, 1500));
    setListState("success");
  }

  if (listState === "success") {
    return (
      <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end justify-center p-4">
        <div className="bg-white rounded-3xl w-full max-w-md p-6 flex flex-col items-center text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-[#ede8f8] flex items-center justify-center text-[#6b4fa0] mb-4">
            <SparkleIcon />
          </div>
          <h2 className="text-xl font-black text-[#1a1a2e] mb-2">Application Received</h2>
          <p className="text-sm text-[#5a5a6e] mb-6 leading-relaxed">
            Your project has been submitted for review. We will reach out via Farcaster if it gets accepted into the Elara Atelier.
          </p>
          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#7b5fb5] to-[#5a4080] text-white font-bold text-sm min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[#f0edf8]">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase mb-0.5">
              Apply for Curation
            </p>
            <h2 className="text-lg font-black text-[#1a1a2e]">List My Project</h2>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-[#f0edf8] text-[#8a8a9a] active:scale-95 transition-transform"
          >
            <XIcon />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Repo URL */}
          <div>
            <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
              Repository URL *
            </label>
            <input
              type="url"
              placeholder="https://github.com/you/your-project"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 min-h-[44px]"
            />
          </div>

          {/* Project name */}
          <div>
            <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
              Project Name *
            </label>
            <input
              type="text"
              placeholder="My Awesome Project"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              maxLength={60}
              className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 min-h-[44px]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
              Description * <span className="font-normal normal-case text-[#b0b0c0]">(min 20 chars)</span>
            </label>
            <textarea
              placeholder="Tell contributors what your project does and why it matters..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
              className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 resize-none"
            />
          </div>

          {/* Farcaster contact */}
          <div>
            <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
              Farcaster Username (optional)
            </label>
            <input
              type="text"
              placeholder="@yourhandle"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 min-h-[44px]"
            />
          </div>

          {/* What happens next */}
          <div className="bg-[#f8f5ff] rounded-2xl p-4 border border-[#e8e0f4]">
            <p className="text-xs font-bold text-[#6b4fa0] mb-2">What happens next?</p>
            <ul className="space-y-1.5">
              {[
                "Your project is reviewed by the Elara curation team",
                "Accepted projects are listed with open issues for contributors",
                "Contributors earn reputation by solving your issues",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-[#5a5a6e]">
                  <span className="w-1 h-1 rounded-full bg-[#6b4fa0] mt-1.5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={!isValid || listState === "submitting"}
            className={`w-full py-4 rounded-full font-bold text-sm transition-all min-h-[52px] active:scale-[0.98] mb-2 ${
              isValid
                ? "bg-gradient-to-b from-[#7b5fb5] to-[#5a4080] text-white shadow-[0_4px_16px_rgba(107,79,160,0.3)]"
                : "bg-[#e8e4f0] text-[#b0b0c0] cursor-not-allowed"
            }`}
          >
            {listState === "submitting" ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Submitting...
              </span>
            ) : (
              "Apply for Curation"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
