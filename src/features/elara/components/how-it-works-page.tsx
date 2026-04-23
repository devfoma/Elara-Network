"use client";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

interface HowItWorksPageProps {
  onClose: () => void;
}

const SECTIONS = [
  {
    emoji: "⬡",
    title: "WHAT IS ELARA?",
    color: PINK,
    content: [
      "Elara Network is a curated developer atelier on Farcaster — a community where engineers share, validate, and get rewarded for real open-source contributions.",
      "Unlike typical social apps, every contribution is verified: you must link a real GitHub PR, issue, or commit. Peers review your work, and an AI agent can assess quality and issue USDC payments automatically.",
    ],
  },
  {
    emoji: "↑",
    title: "SUBMIT A CONTRIBUTION",
    color: "black",
    steps: [
      { label: "PICK A PROJECT", desc: "Go to the Submit tab. Browse curated open-source projects with real open GitHub issues." },
      { label: "CHOOSE AN ISSUE", desc: "Select an issue you've worked on (or are working on). Filter by difficulty: beginner, intermediate, or advanced." },
      { label: "PASTE YOUR PR",   desc: "Enter the URL of your GitHub Pull Request, commit, or code review. It must be on GitHub, GitLab, or Bitbucket." },
      { label: "SUBMIT",          desc: "Hit 'Enter the Atelier'. Your contribution enters the peer review queue." },
    ],
  },
  {
    emoji: "✓",
    title: "PEER VALIDATION",
    color: "#16a34a",
    steps: [
      { label: "REVIEW TAB",       desc: "The Review tab shows all pending contributions from other developers." },
      { label: "READ THE WORK",    desc: "Check the linked PR or commit. Decide if it's a genuine, quality contribution." },
      { label: "VOTE APPROVE/REJECT", desc: "Add an optional comment and cast your vote. You earn +5 reputation per vote." },
      { label: "3 APPROVALS",      desc: "A contribution needs 3 peer approvals to be validated and appear in the main feed." },
    ],
  },
  {
    emoji: "🤖",
    title: "THE ELARA AGENT",
    color: PINK,
    steps: [
      { label: "SUBMIT TO AGENT",  desc: "In the Agent tab, paste your PR URL to trigger an AI review." },
      { label: "AUTOMATED CHECK",  desc: "The agent fetches your PR from GitHub, checks it's merged, and reads the full diff." },
      { label: "AI QUALITY SCORE", desc: "Claude analyzes the code quality and assigns a score from 1–10 based on clarity, impact, and complexity." },
      { label: "AUTO PAYMENT",     desc: "Approved contributions automatically receive 1–5 USDC, sent to your verified Farcaster wallet." },
    ],
  },
  {
    emoji: "◉",
    title: "REPUTATION SYSTEM",
    color: "#1d4ed8",
    content: [
      "+20 REP when your contribution is validated by 3 peers.",
      "+5 REP each time you validate another developer's contribution.",
      "Your total reputation score determines your rank on the Leaderboard.",
      "Top contributors are featured and discoverable across the network.",
    ],
  },
  {
    emoji: "→",
    title: "TIPS FOR NEW USERS",
    color: "black",
    content: [
      "Start with a Beginner-difficulty issue — they're designed for onboarding.",
      "Make sure your PR is merged before submitting to the Agent (it checks).",
      "Peer review first — the more you validate, the more others will validate you.",
      "Connect your wallet on Farcaster to receive USDC rewards from the agent.",
    ],
  },
];

export function HowItWorksPage({ onClose }: HowItWorksPageProps) {
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden" style={{ fontFamily: FONT }}>
      {/* Header */}
      <div className="border-b-4 border-black px-4 pt-5 pb-4 flex items-start justify-between gap-3 shrink-0"
           style={{ background: "black" }}>
        <div>
          <p className="text-[9px] font-black tracking-[0.2em] uppercase mb-1" style={{ color: PINK }}>
            DOCUMENTATION
          </p>
          <h1 className="text-2xl font-black text-white uppercase leading-none">
            HOW IT <span style={{ color: PINK }}>WORKS</span>
          </h1>
          <p className="text-xs font-bold text-white/40 mt-1 uppercase tracking-wider">
            Everything you need to know to get started
          </p>
        </div>
        <button onClick={onClose}
                className="w-10 h-10 border-2 flex items-center justify-center font-black text-xl active:translate-y-0.5 transition-none mt-1 shrink-0"
                style={{ borderColor: PINK, color: PINK }}>
          ✕
        </button>
      </div>

      {/* Table of contents */}
      <div className="shrink-0 border-b-4 border-black overflow-x-auto">
        <div className="flex items-stretch min-w-max">
          {SECTIONS.map((s, i) => (
            <a key={i}
               href={`#section-${i}`}
               className={`flex items-center gap-1.5 px-3 py-2.5 text-[9px] font-black uppercase tracking-wider whitespace-nowrap border-r-2 border-black no-underline ${i < SECTIONS.length - 1 ? "" : ""}`}
               style={{ color: s.color, background: "white" }}>
              <span>{s.emoji}</span>
              <span className="text-black/60">{s.title.split(" ")[0]}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-10 space-y-5">
        {SECTIONS.map((section, i) => (
          <section key={i} id={`section-${i}`} className="border-2 border-black"
                   style={{ boxShadow: "4px 4px 0 black" }}>
            {/* Section header */}
            <div className="flex items-center gap-2.5 px-3 py-3 border-b-2 border-black"
                 style={{ background: section.color }}>
              <span className="text-xl">{section.emoji}</span>
              <h2 className="text-sm font-black uppercase tracking-wider"
                  style={{ color: section.color === "black" || section.color === PINK ? "white" : "white" }}>
                {section.title}
              </h2>
            </div>

            {/* Steps */}
            {"steps" in section && section.steps && (
              <div>
                {section.steps.map((step, si) => (
                  <div key={step.label}
                       className={`flex gap-3 px-3 py-3 ${si < section.steps!.length - 1 ? "border-b-2 border-black" : ""}`}
                       style={{ background: si % 2 === 0 ? "white" : "#fafafa" }}>
                    <div className="w-5 h-5 border-2 border-black flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5"
                         style={{ background: section.color, color: "white" }}>
                      {si + 1}
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-black mb-0.5">{step.label}</p>
                      <p className="text-xs font-bold text-black/60 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Plain content */}
            {"content" in section && section.content && (
              <div className="px-3 py-3 space-y-2">
                {section.content.map((item, ci) => (
                  <p key={ci} className="text-xs font-bold text-black/70 leading-relaxed flex items-start gap-2">
                    <span style={{ color: section.color }} className="font-black shrink-0">→</span>
                    {item}
                  </p>
                ))}
              </div>
            )}
          </section>
        ))}

        {/* CTA */}
        <div className="border-2 border-black p-4" style={{ background: "black", boxShadow: `4px 4px 0 ${PINK}` }}>
          <p className="text-sm font-black text-white uppercase mb-2">READY TO START?</p>
          <p className="text-xs font-bold text-white/60 mb-3 leading-relaxed">
            Head to the Submit tab, pick an open issue from a curated project, and make your first contribution to the Elara atelier.
          </p>
          <button onClick={onClose}
                  className="w-full py-3 border-2 font-black text-sm uppercase tracking-wider min-h-[44px] active:translate-y-0.5 transition-none"
                  style={{ borderColor: PINK, background: PINK, color: "white", boxShadow: "3px 3px 0 white", fontFamily: FONT }}>
            GO SUBMIT A CONTRIBUTION →
          </button>
        </div>
      </div>
    </div>
  );
}
