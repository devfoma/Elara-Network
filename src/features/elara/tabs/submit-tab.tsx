"use client";

import { useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { submitContribution } from "@/db/actions/contribution-actions";
import type { ContributionType, Project, ProjectIssue } from "@/features/elara/types";
import { SubmitTypeSelector } from "@/features/elara/components/submit-type-selector";
import { ProjectIssuePicker } from "@/features/elara/components/project-issue-picker";
import { ListProjectModal } from "@/features/elara/components/list-project-modal";

type SubmitState = "idle" | "submitting" | "success" | "error";

interface SelectedIssue {
  project: Project;
  issue: ProjectIssue;
}

// ---- Icons ----

function ArrowLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

// ---- Success screen ----

function SuccessScreen({ issue, project }: { issue: ProjectIssue; project: Project }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24">
      <div className="w-20 h-20 rounded-full bg-[#ede8f8] flex items-center justify-center mb-5 text-[#6b4fa0]">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      </div>
      <h2 className="text-xl font-black text-[#1a1a2e] mb-1">Contribution Submitted</h2>
      <p className="text-xs text-[#6b4fa0] font-semibold mb-4">
        {project.name} — #{issue.number}
      </p>
      <p className="text-sm text-[#5a5a6e] text-center max-w-[260px] mb-6">
        Your work has entered the atelier. Peer validation will begin shortly.
      </p>
      <div className="w-full space-y-2 max-w-[320px]">
        <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(107,79,160,0.08)]">
          <span className="text-emerald-500 shrink-0"><CheckIcon /></span>
          <p className="text-xs text-[#5a5a6e]">Saved to the Elara Network</p>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(107,79,160,0.08)]">
          <span className="text-[#c4b8d8] shrink-0"><ClockIcon /></span>
          <p className="text-xs text-[#5a5a6e]">Awaiting 3 peer approvals · +5 rep earned</p>
        </div>
      </div>
    </div>
  );
}

// ---- Contribution form ----

interface ContributionFormProps {
  selected: SelectedIssue;
  onBack: () => void;
  onSuccess: (s: SelectedIssue) => void;
}

function ContributionForm({ selected, onBack, onSuccess }: ContributionFormProps) {
  const { data: user } = useFarcasterUser();
  const [type, setType] = useState<ContributionType>("pull_request");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState(
    `Fix #${selected.issue.number}: ${selected.issue.title}`
  );
  const [description, setDescription] = useState("");
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const isValid =
    url.trim().startsWith("https://") &&
    (url.includes("github.com") || url.includes("gitlab.com") || url.includes("bitbucket.org")) &&
    title.trim().length >= 5;

  async function handleSubmit() {
    if (!isValid || submitState === "submitting") return;
    if (!user) {
      setErrorMsg("Sign in with Farcaster to submit.");
      setSubmitState("error");
      return;
    }
    setSubmitState("submitting");
    setErrorMsg("");
    try {
      await submitContribution({
        type,
        url: url.trim(),
        title: title.trim(),
        description: description.trim() || undefined,
        repositoryUrl: selected.project.repositoryUrl,
        fid: user.fid,
        username: user.username ?? `fid:${user.fid}`,
        pfpUrl: user.pfpUrl ?? `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fid}`,
        tags: selected.issue.labels,
      });
      onSuccess(selected);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setSubmitState("error");
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Back + header */}
      <div className="px-4 pt-5 pb-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[#6b4fa0] text-sm font-semibold mb-4 min-h-[36px] active:opacity-70 transition-opacity"
        >
          <ArrowLeftIcon />
          Back to projects
        </button>
        <p className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase mb-1">
          Submit Work
        </p>
        <h1 className="text-2xl font-black text-[#1a1a2e] leading-tight">
          Elevate Your <span className="italic text-[#6b4fa0]">Engineering.</span>
        </h1>
      </div>

      <div className="px-4 pb-24 space-y-4">
        {/* Issue context banner */}
        <div className="bg-[#f8f5ff] rounded-2xl p-4 border border-[#e0d8f4]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase mb-1">
                Working on
              </p>
              <p className="text-sm font-black text-[#1a1a2e] truncate">
                {selected.project.name}
              </p>
              <p className="text-xs text-[#5a5a6e] mt-0.5 line-clamp-2">
                #{selected.issue.number} — {selected.issue.title}
              </p>
            </div>
            <button
              onClick={onBack}
              className="text-[#8a8a9a] text-xs underline underline-offset-2 shrink-0 min-h-[36px] pt-1 active:opacity-70"
            >
              Change
            </button>
          </div>
        </div>

        {/* Type */}
        <SubmitTypeSelector value={type} onChange={setType} />

        {/* URL */}
        <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
          <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
            PR / Commit URL *
          </label>
          <input
            type="url"
            placeholder="https://github.com/org/repo/pull/123"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 min-h-[44px]"
          />
          <p className="text-[10px] text-[#8a8a9a] mt-2">GitHub, GitLab, or Bitbucket only</p>
        </div>

        {/* Title */}
        <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
          <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
            Title *
          </label>
          <input
            type="text"
            placeholder="What did you build or fix?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 min-h-[44px]"
          />
        </div>

        {/* Description */}
        <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(107,79,160,0.08)] p-4">
          <label className="text-[10px] font-bold tracking-widest text-[#8a8a9a] uppercase block mb-2">
            Description <span className="font-normal normal-case text-[#b0b0c0]">(optional)</span>
          </label>
          <textarea
            placeholder="Describe the impact — performance wins, new patterns, elegance achieved..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={3}
            className="w-full bg-[#f8f6fc] border-0 rounded-xl px-4 py-3 text-sm text-[#2d2d3a] placeholder:text-[#c4b8d8] focus:outline-none focus:ring-2 focus:ring-[#6b4fa0]/30 resize-none"
          />
          <p className="text-[10px] text-[#b0b0c0] mt-1 text-right">{description.length}/2000</p>
        </div>

        {/* Validation notice */}
        <div className="bg-[#f8f5ff] rounded-2xl p-4 border border-[#e8e0f4] flex items-start gap-3">
          <span className="text-[#6b4fa0] mt-0.5 shrink-0"><SparkleIcon /></span>
          <div>
            <p className="text-xs font-bold text-[#6b4fa0] mb-1">Peer Validation</p>
            <p className="text-xs text-[#5a5a6e] leading-relaxed">
              3 peers will review your work. Getting validated earns +20 rep and places it in the curated feed.
            </p>
          </div>
        </div>

        {/* Error */}
        {submitState === "error" && (
          <div className="bg-[#fff0f0] rounded-2xl p-4 border border-red-100">
            <p className="text-xs text-red-500 font-semibold">{errorMsg}</p>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!isValid || submitState === "submitting"}
          className={`w-full py-4 rounded-full font-bold text-sm transition-all min-h-[52px] active:scale-[0.98] ${
            isValid && submitState !== "submitting"
              ? "bg-gradient-to-b from-[#7b5fb5] to-[#5a4080] text-white shadow-[0_4px_16px_rgba(107,79,160,0.3)]"
              : "bg-[#e8e4f0] text-[#b0b0c0] cursor-not-allowed"
          }`}
        >
          {submitState === "submitting" ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              Submitting...
            </span>
          ) : (
            "Enter the Atelier"
          )}
        </button>
      </div>
    </div>
  );
}

// ---- Main tab ----

export function SubmitTab() {
  const [selected, setSelected]         = useState<SelectedIssue | null>(null);
  const [completed, setCompleted]       = useState<SelectedIssue | null>(null);
  const [showListModal, setShowListModal] = useState(false);

  function handleIssueSelect(project: Project, issue: ProjectIssue) {
    setSelected({ project, issue });
    setCompleted(null);
  }

  function handleSuccess(s: SelectedIssue) {
    setCompleted(s);
    setSelected(null);
    // Auto-return to browse after 5s
    setTimeout(() => setCompleted(null), 5000);
  }

  // Success screen
  if (completed) {
    return <SuccessScreen project={completed.project} issue={completed.issue} />;
  }

  // Contribution form
  if (selected) {
    return (
      <ContributionForm
        selected={selected}
        onBack={() => setSelected(null)}
        onSuccess={handleSuccess}
      />
    );
  }

  // Browse projects
  return (
    <>
      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="px-4 pt-5 pb-4">
          <p className="text-[10px] font-bold tracking-widest text-[#6b4fa0] uppercase mb-1">
            Explore Projects
          </p>
          <h1 className="text-2xl font-black text-[#1a1a2e] leading-tight">
            The <span className="italic text-[#6b4fa0]">Atelier</span> Queue
          </h1>
          <p className="text-xs text-[#5a5a6e] mt-1">
            Pick an open issue, solve it, and submit your PR to earn reputation.
          </p>
        </div>

        <div className="px-4 pb-28 space-y-3">
          <ProjectIssuePicker onSelect={handleIssueSelect} />
        </div>
      </div>

      {/* Floating CTA */}
      <div className="absolute bottom-20 right-4">
        <button
          onClick={() => setShowListModal(true)}
          className="flex items-center gap-2 bg-gradient-to-b from-[#7b5fb5] to-[#5a4080] text-white text-xs font-bold px-4 py-3 rounded-full shadow-[0_4px_16px_rgba(107,79,160,0.4)] active:scale-95 transition-transform min-h-[44px]"
        >
          <PlusIcon />
          List My Project
        </button>
      </div>

      {showListModal && <ListProjectModal onClose={() => setShowListModal(false)} />}
    </>
  );
}
