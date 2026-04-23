"use client";

import { useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { submitContribution } from "@/db/actions/contribution-actions";
import type { ContributionType, Project, ProjectIssue } from "@/features/elara/types";
import { ProjectIssuePicker } from "@/features/elara/components/project-issue-picker";
import { ListProjectModal } from "@/features/elara/components/list-project-modal";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

type SubmitState = "idle" | "submitting" | "success" | "error";

interface SelectedIssue {
  project: Project;
  issue: ProjectIssue;
}

const TYPES: { value: ContributionType; label: string; emoji: string }[] = [
  { value: "pull_request", label: "PULL REQUEST", emoji: "⬡" },
  { value: "review",       label: "CODE REVIEW",  emoji: "✓" },
  { value: "issue",        label: "ISSUE REPORT", emoji: "⚑" },
  { value: "commit",       label: "COMMIT",        emoji: "↑" },
];

// ---- Success screen ----
function SuccessScreen({ issue, project }: { issue: ProjectIssue; project: Project }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24 bg-white"
         style={{ fontFamily: FONT }}>
      <div className="w-20 h-20 border-4 border-black flex items-center justify-center text-3xl mb-5"
           style={{ boxShadow: `4px 4px 0 ${PINK}`, background: PINK }}>
        ✓
      </div>
      <h2 className="text-xl font-black text-black uppercase mb-1">CONTRIBUTION SUBMITTED</h2>
      <p className="text-xs font-black mb-5" style={{ color: PINK }}>
        {project.name} — #{issue.number}
      </p>
      <p className="text-sm font-bold text-black/60 text-center max-w-[260px] mb-6 leading-relaxed">
        Your work has entered the atelier. Peer validation will begin shortly.
      </p>
      <div className="w-full max-w-[320px] space-y-2">
        {[
          { icon: "✓", label: "Saved to the Elara Network",          ok: true  },
          { icon: "…", label: "Awaiting 3 peer approvals · +5 rep earned", ok: false },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-3 border-2 border-black p-3"
               style={{ boxShadow: "3px 3px 0 black", background: row.ok ? "#e6f9ee" : "#fafafa" }}>
            <span className="font-black text-sm">{row.icon}</span>
            <p className="text-xs font-bold text-black/60">{row.label}</p>
          </div>
        ))}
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
  const [title, setTitle] = useState(`Fix #${selected.issue.number}: ${selected.issue.title}`);
  const [description, setDescription] = useState("");
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const isValid =
    url.trim().startsWith("https://") &&
    (url.includes("github.com") || url.includes("gitlab.com") || url.includes("bitbucket.org")) &&
    title.trim().length >= 5;

  async function handleSubmit() {
    if (!isValid || submitState === "submitting" || !user) {
      if (!user) setErrorMsg("Sign in with Farcaster to submit.");
      setSubmitState("error");
      return;
    }
    setSubmitState("submitting");
    try {
      await submitContribution({
        type, url: url.trim(), title: title.trim(),
        description: description.trim() || undefined,
        repositoryUrl: selected.project.repositoryUrl,
        fid: user.fid, username: user.username ?? `fid:${user.fid}`,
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
    <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>
      <div className="border-b-4 border-black px-4 pt-5 pb-4">
        <button onClick={onBack}
                className="flex items-center gap-1.5 font-black text-xs uppercase tracking-wider mb-4 min-h-[36px]"
                style={{ color: PINK }}>
          ← BACK TO PROJECTS
        </button>
        <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-1">SUBMIT WORK</p>
        <h1 className="text-2xl font-black text-black uppercase leading-none">
          ELEVATE YOUR <span style={{ color: PINK }}>ENGINEERING</span>
        </h1>
      </div>

      <div className="px-4 pt-4 pb-28 space-y-4">
        {/* Issue context */}
        <div className="border-2 border-black p-3" style={{ background: "#fafafa", boxShadow: "3px 3px 0 black" }}>
          <p className="text-[9px] font-black tracking-widest uppercase text-black/40 mb-1">WORKING ON</p>
          <p className="text-sm font-black text-black uppercase truncate">{selected.project.name}</p>
          <p className="text-xs font-bold text-black/50 mt-0.5">#{selected.issue.number} — {selected.issue.title}</p>
          <button onClick={onBack} className="text-[10px] font-black underline mt-1.5" style={{ color: PINK }}>
            CHANGE ISSUE
          </button>
        </div>

        {/* Type selector */}
        <div>
          <p className="text-[9px] font-black tracking-widest uppercase text-black/40 mb-2">CONTRIBUTION TYPE</p>
          <div className="grid grid-cols-2 gap-2">
            {TYPES.map((t) => (
              <button key={t.value} onClick={() => setType(t.value)}
                      className="flex items-center gap-2 border-2 border-black px-3 py-2.5 text-xs font-black uppercase tracking-wider min-h-[44px] active:translate-y-0.5 transition-none"
                      style={{
                        background: type === t.value ? "black" : "white",
                        color: type === t.value ? PINK : "black",
                        boxShadow: type === t.value ? "none" : "2px 2px 0 black",
                        fontFamily: FONT,
                      }}>
                <span>{t.emoji}</span> {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* URL */}
        <div>
          <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">
            PR / COMMIT URL *
          </label>
          <input type="url" placeholder="https://github.com/org/repo/pull/123"
                 value={url} onChange={(e) => setUrl(e.target.value)}
                 className="w-full border-2 border-black px-3 py-3 text-sm font-bold text-black bg-white focus:outline-none min-h-[44px]"
                 style={{ fontFamily: FONT }} />
          <p className="text-[9px] font-bold text-black/40 mt-1">GITHUB, GITLAB, OR BITBUCKET ONLY</p>
        </div>

        {/* Title */}
        <div>
          <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">
            TITLE *
          </label>
          <input type="text" placeholder="What did you build or fix?" maxLength={200}
                 value={title} onChange={(e) => setTitle(e.target.value)}
                 className="w-full border-2 border-black px-3 py-3 text-sm font-bold text-black bg-white focus:outline-none min-h-[44px]"
                 style={{ fontFamily: FONT }} />
        </div>

        {/* Description */}
        <div>
          <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">
            DESCRIPTION <span className="font-normal normal-case">(optional)</span>
          </label>
          <textarea placeholder="Describe the impact — performance wins, new patterns, elegance achieved..."
                    value={description} onChange={(e) => setDescription(e.target.value)}
                    maxLength={2000} rows={3}
                    className="w-full border-2 border-black px-3 py-3 text-sm font-bold text-black bg-white focus:outline-none resize-none"
                    style={{ fontFamily: FONT }} />
          <p className="text-[9px] font-bold text-black/30 mt-1 text-right">{description.length}/2000</p>
        </div>

        {/* Peer validation notice */}
        <div className="border-2 border-black p-3 flex items-start gap-3" style={{ background: "#fafafa" }}>
          <span className="font-black text-lg" style={{ color: PINK }}>⬡</span>
          <div>
            <p className="text-xs font-black text-black uppercase mb-0.5">PEER VALIDATION</p>
            <p className="text-xs font-bold text-black/50 leading-relaxed">
              3 peers will review your work. Validated = +20 rep and placement in the curated feed.
            </p>
          </div>
        </div>

        {submitState === "error" && (
          <div className="border-2 p-3" style={{ borderColor: PINK, background: "#fff0f0" }}>
            <p className="text-xs font-black" style={{ color: PINK }}>{errorMsg}</p>
          </div>
        )}

        <button onClick={handleSubmit} disabled={!isValid || submitState === "submitting"}
                className="w-full py-4 border-2 border-black font-black text-sm uppercase tracking-wider min-h-[52px] active:translate-y-0.5 transition-none disabled:opacity-50"
                style={{
                  background: isValid && submitState !== "submitting" ? "black" : "#ccc",
                  color: "white",
                  boxShadow: isValid && submitState !== "submitting" ? `4px 4px 0 ${PINK}` : "none",
                  fontFamily: FONT,
                }}>
          {submitState === "submitting" ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" />
              SUBMITTING...
            </span>
          ) : "ENTER THE ATELIER →"}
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

  if (completed) return <SuccessScreen project={completed.project} issue={completed.issue} />;

  if (selected) {
    return (
      <ContributionForm
        selected={selected}
        onBack={() => setSelected(null)}
        onSuccess={(s) => { setCompleted(s); setSelected(null); setTimeout(() => setCompleted(null), 5000); }}
      />
    );
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>
        <div className="border-b-4 border-black px-4 pt-5 pb-4">
          <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-1">EXPLORE PROJECTS</p>
          <h1 className="text-2xl font-black text-black uppercase leading-none">
            THE <span style={{ color: PINK }}>ATELIER</span> QUEUE
          </h1>
          <p className="text-xs font-bold text-black/40 mt-1 uppercase tracking-wider">
            Pick an issue, solve it, submit your PR to earn rep.
          </p>
        </div>
        <div className="px-4 pt-4 pb-28 space-y-3">
          <ProjectIssuePicker onSelect={(project, issue) => { setSelected({ project, issue }); setCompleted(null); }} />
        </div>
      </div>

      {/* Floating CTA */}
      <div className="absolute bottom-20 right-4">
        <button onClick={() => setShowListModal(true)}
                className="flex items-center gap-2 border-2 border-black text-xs font-black px-4 py-3 uppercase tracking-wider min-h-[44px] active:translate-y-0.5 transition-none"
                style={{ background: "black", color: PINK, boxShadow: `4px 4px 0 ${PINK}`, fontFamily: FONT }}>
          + LIST MY PROJECT
        </button>
      </div>

      {showListModal && <ListProjectModal onClose={() => setShowListModal(false)} />}
    </>
  );
}
