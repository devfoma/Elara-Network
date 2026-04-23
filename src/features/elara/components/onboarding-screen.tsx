"use client";

const FEATURES = [
  { emoji: "⬡", title: "SHARE CONTRIBUTIONS", description: "Showcase PRs, commits, and reviews from real projects" },
  { emoji: "✓",  title: "PEER VALIDATION",     description: "Earn reputation by reviewing and validating others' work" },
  { emoji: "↑",  title: "BUILD REPUTATION",    description: "Climb the leaderboard as your work gets validated" },
];

function FarcasterIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1000 1000" fill="currentColor">
      <path d="M257.778 155.556H742.222V844.444H671.111V528.889H670.414C662.554 441.677 589.258 373.333 500 373.333C410.742 373.333 337.446 441.677 329.586 528.889H328.889V844.444H257.778V155.556Z" />
      <path d="M128.889 253.333L157.778 351.111H182.222V746.667C169.949 746.667 160 756.616 160 768.889V795.556H155.556C143.283 795.556 133.333 805.505 133.333 817.778V844.444H382.222V817.778C382.222 805.505 372.273 795.556 360 795.556H355.556V768.889C355.556 756.616 345.606 746.667 333.333 746.667H306.667V253.333H128.889Z" />
      <path d="M675.556 746.667C663.283 746.667 653.333 756.616 653.333 768.889V795.556H648.889C636.616 795.556 626.667 805.505 626.667 817.778V844.444H875.556V817.778C875.556 805.505 865.606 795.556 853.333 795.556H848.889V768.889C848.889 756.616 838.94 746.667 826.667 746.667V351.111H851.111L880 253.333H702.222V746.667H675.556Z" />
    </svg>
  );
}

interface OnboardingScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
}

export function OnboardingScreen({ onSignIn, isSigningIn }: OnboardingScreenProps) {
  return (
    <div className="h-dvh flex flex-col bg-white overflow-hidden border-4 border-black"
         style={{ fontFamily: "Arial, sans-serif" }}>

      {/* ── HERO BLOCK ── */}
      <div className="shrink-0 bg-black px-5 pt-10 pb-7 relative overflow-hidden">
        {/* Neon corner accent */}
        <div className="absolute top-0 right-0 w-20 h-20"
             style={{ background: "#FF375F", clipPath: "polygon(100% 0, 0 0, 100% 100%)" }} />

        <div className="mb-4 w-14 h-14 border-4 flex items-center justify-center"
             style={{ borderColor: "#FF375F", boxShadow: "4px 4px 0 #FF375F" }}>
          <span className="text-white font-black text-2xl">E</span>
        </div>

        <p className="text-[10px] font-black tracking-[0.25em] uppercase mb-1"
           style={{ color: "#FF375F" }}>
          WELCOME TO
        </p>
        <h1 className="text-4xl font-black text-white leading-none tracking-tight uppercase">
          ELARA<br />
          <span style={{ color: "#FF375F" }}>NETWORK</span>
        </h1>
        <p className="text-xs text-white/60 mt-3 leading-relaxed max-w-[280px]">
          The curated developer atelier on Farcaster — where technical excellence meets recognition.
        </p>
      </div>

      {/* ── FEATURES ── */}
      <div className="flex-1 overflow-y-auto">
        {FEATURES.map((f, i) => (
          <div key={f.title}
               className="flex items-start gap-4 px-5 py-4 border-b-2 border-black"
               style={{ background: i % 2 === 0 ? "white" : "#fafafa" }}>
            <div className="w-10 h-10 border-2 border-black flex items-center justify-center shrink-0 font-black text-xl"
                 style={{ boxShadow: "3px 3px 0 #FF375F", background: "white" }}>
              {f.emoji}
            </div>
            <div>
              <p className="text-xs font-black text-black uppercase tracking-wider">{f.title}</p>
              <p className="text-xs text-black/50 mt-0.5 leading-relaxed">{f.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── CTA ── */}
      <div className="shrink-0 p-5 border-t-4 border-black">
        <button
          onClick={onSignIn}
          disabled={isSigningIn}
          className="w-full py-4 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-3 min-h-[56px] border-4 border-black transition-none active:translate-y-0.5"
          style={{
            background: isSigningIn ? "#ccc" : "#FF375F",
            color: "white",
            boxShadow: isSigningIn ? "none" : "4px 4px 0 black",
            fontFamily: "Arial, sans-serif",
          }}
        >
          {isSigningIn ? (
            <>
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              CONNECTING...
            </>
          ) : (
            <>
              <FarcasterIcon size={20} />
              SIGN IN WITH FARCASTER
            </>
          )}
        </button>
        <p className="text-center text-[10px] text-black/40 mt-3 uppercase tracking-wider font-bold">
          Uses your Farcaster identity — no wallet needed
        </p>
      </div>
    </div>
  );
}
