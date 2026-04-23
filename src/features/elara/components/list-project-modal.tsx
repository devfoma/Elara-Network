"use client";

import { useState } from "react";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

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
    await new Promise((r) => setTimeout(r, 1500));
    setListState("success");
  }

  if (listState === "success") {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center p-4" style={{ fontFamily: FONT }}>
        <div className="bg-white border-4 border-black w-full max-w-md p-6 flex flex-col items-center text-center"
             style={{ boxShadow: `6px 6px 0 ${PINK}` }}>
          <div className="w-16 h-16 border-4 border-black flex items-center justify-center text-3xl mb-4"
               style={{ background: PINK, boxShadow: "4px 4px 0 black" }}>
            ✓
          </div>
          <h2 className="text-xl font-black text-black uppercase mb-2">APPLICATION RECEIVED</h2>
          <p className="text-sm font-bold text-black/60 mb-6 leading-relaxed">
            Your project has been submitted for review. We will reach out via Farcaster if accepted into the Elara Atelier.
          </p>
          <button onClick={onClose}
                  className="w-full py-4 border-2 border-black font-black text-sm uppercase tracking-wider min-h-[44px] active:translate-y-0.5 transition-none"
                  style={{ background: "black", color: "white", boxShadow: `4px 4px 0 ${PINK}`, fontFamily: FONT }}>
            DONE
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center p-4" style={{ fontFamily: FONT }}>
      <div className="bg-white border-4 border-black w-full max-w-md max-h-[90dvh] overflow-y-auto"
           style={{ boxShadow: `6px 6px 0 ${PINK}` }}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b-4 border-black"
             style={{ background: "black" }}>
          <div>
            <p className="text-[9px] font-black tracking-[0.2em] uppercase mb-0.5" style={{ color: PINK }}>
              APPLY FOR CURATION
            </p>
            <h2 className="text-lg font-black text-white uppercase">LIST MY PROJECT</h2>
          </div>
          <button onClick={onClose}
                  className="w-10 h-10 border-2 flex items-center justify-center font-black text-xl active:translate-y-0.5 transition-none"
                  style={{ borderColor: PINK, color: PINK }}>
            ✕
          </button>
        </div>

        <div className="px-4 py-4 space-y-3">
          {[
            { id: "repoUrl", label: "REPOSITORY URL *", placeholder: "https://github.com/you/your-project", value: repoUrl, onChange: setRepoUrl, type: "url" },
            { id: "name",    label: "PROJECT NAME *",   placeholder: "My Awesome Project",                  value: projectName, onChange: setProjectName, type: "text" },
            { id: "contact", label: "FARCASTER HANDLE (OPTIONAL)", placeholder: "@yourhandle", value: contact, onChange: setContact, type: "text" },
          ].map((f) => (
            <div key={f.id}>
              <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">{f.label}</label>
              <input type={f.type} placeholder={f.placeholder} value={f.value}
                     onChange={(e) => f.onChange(e.target.value)}
                     className="w-full border-2 border-black px-3 py-2.5 text-sm font-bold text-black bg-white focus:outline-none min-h-[44px]"
                     style={{ fontFamily: FONT }} />
            </div>
          ))}

          <div>
            <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">
              DESCRIPTION * <span className="font-normal normal-case">(min 20 chars)</span>
            </label>
            <textarea placeholder="Tell contributors what your project does and why it matters..."
                      value={description} onChange={(e) => setDescription(e.target.value)}
                      maxLength={500} rows={3}
                      className="w-full border-2 border-black px-3 py-2.5 text-sm font-bold text-black bg-white focus:outline-none resize-none"
                      style={{ fontFamily: FONT }} />
          </div>

          {/* What happens */}
          <div className="border-2 border-black p-3" style={{ background: "#fafafa" }}>
            <p className="text-[9px] font-black tracking-widest uppercase mb-2" style={{ color: PINK }}>
              WHAT HAPPENS NEXT?
            </p>
            {[
              "Your project is reviewed by the Elara curation team",
              "Accepted projects are listed with open issues for contributors",
              "Contributors earn reputation by solving your issues",
            ].map((item, i) => (
              <p key={i} className="text-xs font-bold text-black/60 mb-1 flex items-start gap-1.5">
                <span style={{ color: PINK }} className="shrink-0 mt-0.5">→</span> {item}
              </p>
            ))}
          </div>

          <button onClick={handleSubmit} disabled={!isValid || listState === "submitting"}
                  className="w-full py-4 border-2 border-black font-black text-sm uppercase tracking-wider min-h-[52px] mb-2 active:translate-y-0.5 transition-none disabled:opacity-50"
                  style={{
                    background: isValid ? "black" : "#ccc",
                    color: "white",
                    boxShadow: isValid ? `4px 4px 0 ${PINK}` : "none",
                    fontFamily: FONT,
                  }}>
            {listState === "submitting" ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" />
                SUBMITTING...
              </span>
            ) : "APPLY FOR CURATION →"}
          </button>
        </div>
      </div>
    </div>
  );
}
