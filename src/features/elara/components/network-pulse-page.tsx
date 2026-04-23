"use client";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

interface NetworkPulsePageProps {
  onClose: () => void;
}

const UPDATES = [
  {
    date: "APR 2025",
    tag: "MILESTONE",
    tagColor: PINK,
    title: "Network Expansion — 400+ Ethereum Projects Added",
    body: "Elara Network has integrated 400+ new Ethereum-based projects into the Discovery engine. Contributors can now browse open issues across DeFi, NFT tooling, infrastructure, and developer toolkits.",
    stats: [
      { value: "400+", label: "PROJECTS" },
      { value: "2.1K", label: "OPEN ISSUES" },
      { value: "18K",  label: "CONTRIBUTORS" },
    ],
  },
  {
    date: "MAR 2025",
    tag: "FEATURE",
    tagColor: "black",
    title: "AI Agent Reviews Launched",
    body: "The Elara Agent is now live. Submit any merged GitHub PR and the agent will assess code quality using Claude, issue a verdict (1–10 quality score), and automatically send USDC rewards to approved contributors.",
    stats: [
      { value: "Claude", label: "AI MODEL" },
      { value: "1–5",    label: "USDC REWARD" },
      { value: "<30s",   label: "REVIEW TIME" },
    ],
  },
  {
    date: "FEB 2025",
    tag: "UPDATE",
    tagColor: "#1d4ed8",
    title: "Peer Review System v2",
    body: "Peer validation is now real-time with 30-second polling. Validators earn +5 reputation per vote. Three peer approvals are required to validate a contribution and place it in the curated feed.",
    stats: [
      { value: "+5",  label: "REP/VOTE" },
      { value: "3",   label: "APPROVALS NEEDED" },
      { value: "30s", label: "POLL INTERVAL" },
    ],
  },
  {
    date: "JAN 2025",
    tag: "LAUNCH",
    tagColor: "#16a34a",
    title: "Elara Network Goes Live on Farcaster",
    body: "The curated developer atelier is open. Submit your GitHub contributions, earn reputation through peer validation, and discover high-quality open source work — all on Farcaster.",
    stats: null,
  },
];

export function NetworkPulsePage({ onClose }: NetworkPulsePageProps) {
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden" style={{ fontFamily: FONT }}>
      {/* Header */}
      <div className="border-b-4 border-black px-4 pt-5 pb-4 flex items-start justify-between gap-3 shrink-0"
           style={{ background: "black" }}>
        <div>
          <p className="text-[9px] font-black tracking-[0.2em] uppercase mb-1" style={{ color: PINK }}>
            ⚡ NETWORK UPDATES
          </p>
          <h1 className="text-2xl font-black text-white uppercase leading-none">
            NETWORK <span style={{ color: PINK }}>PULSE</span>
          </h1>
          <p className="text-xs font-bold text-white/40 mt-1 uppercase tracking-wider">
            What's happening in the Elara ecosystem
          </p>
        </div>
        <button onClick={onClose}
                className="w-10 h-10 border-2 flex items-center justify-center font-black text-xl active:translate-y-0.5 transition-none mt-1 shrink-0"
                style={{ borderColor: PINK, color: PINK, background: "transparent" }}>
          ✕
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-10 space-y-5">
        {UPDATES.map((update, i) => (
          <article key={i} className="border-2 border-black bg-white"
                   style={{ boxShadow: "4px 4px 0 black" }}>
            {/* Card header */}
            <div className="flex items-center justify-between px-3 py-2.5 border-b-2 border-black"
                 style={{ background: "#fafafa" }}>
              <span className="text-[9px] font-black border-2 border-black px-2 py-0.5 uppercase"
                    style={{ background: update.tagColor, color: "white" }}>
                {update.tag}
              </span>
              <span className="text-[9px] font-black text-black/40 uppercase tracking-widest">
                {update.date}
              </span>
            </div>

            {/* Body */}
            <div className="px-3 py-3 border-b-2 border-black">
              <h3 className="text-sm font-black text-black uppercase leading-tight mb-2">
                {update.title}
              </h3>
              <p className="text-xs font-bold text-black/60 leading-relaxed">
                {update.body}
              </p>
            </div>

            {/* Stats */}
            {update.stats && (
              <div className="flex">
                {update.stats.map((s, si) => (
                  <div key={s.label}
                       className={`flex-1 py-3 text-center ${si < update.stats!.length - 1 ? "border-r-2 border-black" : ""}`}>
                    <p className="text-base font-black text-black">{s.value}</p>
                    <p className="text-[8px] font-black text-black/40 uppercase tracking-widest">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}

        {/* Subscribe CTA */}
        <div className="border-2 border-black p-4 flex items-start gap-3"
             style={{ background: PINK, boxShadow: "4px 4px 0 black" }}>
          <span className="text-white font-black text-xl">📡</span>
          <div>
            <p className="text-xs font-black text-white uppercase mb-1">STAY IN THE LOOP</p>
            <p className="text-xs font-bold text-white/80 leading-relaxed">
              Follow @elara on Farcaster to get network updates, new project listings, and contributor spotlights.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
