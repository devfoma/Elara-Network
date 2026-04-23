"use client";

import { useState, useEffect, useCallback } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { getAgentReviews } from "@/db/actions/agent-actions";
import type { AgentReview } from "@/db/actions/agent-actions";
import { AdminAnalyticsModal } from "@/features/elara/components/admin-analytics-modal";

const FONT = "Arial, sans-serif";
const PINK = "#FF375F";

// ---- Quality dots ----
function QualityDots({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="w-2 h-2 border border-black"
             style={{ background: i < score ? (score >= 7 ? "#16a34a" : score >= 4 ? "#f59e0b" : PINK) : "white" }} />
      ))}
    </div>
  );
}

// ---- Review card ----
interface ReviewCardProps {
  review: AgentReview;
  onPay: (reviewId: string, contributorFid: number, rewardUsdc: number) => Promise<void>;
  canPay: boolean;
}

function ReviewCard({ review, onPay, canPay }: ReviewCardProps) {
  const [paying, setPaying] = useState(false);

  const verdictStyle = {
    approved: { bg: "#e6f9ee", border: "black", text: "✓ APPROVED" },
    rejected: { bg: "#fff0f0", border: PINK, text: "✕ REJECTED" },
    error:    { bg: "#fff8e6", border: "black", text: "! ERROR" },
    pending:  { bg: "#fafafa", border: "black", text: "… PENDING" },
  }[review.verdict];

  const payStyle = {
    sent:    { bg: "black",   color: "white",  text: `✓ PAID $${review.rewardUsdc}` },
    pending: { bg: "#f59e0b", color: "white",  text: "PAYING…" },
    failed:  { bg: PINK,      color: "white",  text: "FAILED" },
    none:    null,
  }[review.paymentStatus];

  async function handlePay() {
    setPaying(true);
    await onPay(review.id, review.contributorFid, review.rewardUsdc);
    setPaying(false);
  }

  return (
    <div className="border-2 border-black bg-white" style={{ boxShadow: "4px 4px 0 black", fontFamily: FONT }}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-3 py-2.5 border-b-2 border-black"
           style={{ background: verdictStyle.bg }}>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black text-black uppercase truncate">
            {review.prTitle ?? review.prUrl}
          </p>
          <p className="text-[10px] text-black/50 font-bold mt-0.5">
            @{review.contributorUsername}
            {review.repoOwner && review.repoName && ` · ${review.repoOwner}/${review.repoName}${review.prNumber ? `#${review.prNumber}` : ""}`}
          </p>
        </div>
        <span className="text-[9px] font-black border-2 px-2 py-0.5 shrink-0 uppercase tracking-wider"
              style={{ borderColor: verdictStyle.border, color: review.verdict === "rejected" ? PINK : "black" }}>
          {verdictStyle.text}
        </span>
      </div>

      {/* Quality */}
      {review.qualityScore !== null && (
        <div className="flex items-center gap-2 px-3 py-2 border-b-2 border-black">
          <span className="text-[9px] font-black uppercase tracking-widest text-black/40 w-14">QUALITY</span>
          <QualityDots score={review.qualityScore} />
          <span className="text-[9px] font-black" style={{ color: PINK }}>{review.qualityScore}/10</span>
        </div>
      )}

      {/* Reasoning */}
      {review.reasoning && (
        <div className="px-3 py-2.5 border-b-2 border-black" style={{ background: "#fafafa" }}>
          <p className="text-xs font-bold text-black/70 leading-relaxed italic">
            &ldquo;{review.reasoning}&rdquo;
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between px-3 py-2.5 gap-2">
        <div className="flex items-center gap-3">
          <a href={review.prUrl} target="_blank" rel="noopener noreferrer"
             className="text-[10px] font-black uppercase tracking-wider underline"
             style={{ color: PINK }}>↗ VIEW PR</a>
          {review.prMerged !== null && (
            <span className="text-[9px] font-black border border-black px-1.5 py-0.5 uppercase"
                  style={{ background: review.prMerged ? "#e6f9ee" : "#fff0f0", color: review.prMerged ? "#16a34a" : PINK }}>
              {review.prMerged ? "MERGED" : "NOT MERGED"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {payStyle && (
            <a href={review.txHash ? `https://basescan.org/tx/${review.txHash}` : undefined}
               target="_blank" rel="noopener noreferrer"
               className="text-[9px] font-black border-2 border-black px-2.5 py-1 uppercase tracking-wider"
               style={{ background: payStyle.bg, color: payStyle.color }}>
              {payStyle.text}
            </a>
          )}
          {review.verdict === "approved" && review.rewardUsdc > 0 && review.paymentStatus === "pending" && canPay && (
            <button onClick={handlePay} disabled={paying}
                    className="text-[9px] font-black border-2 border-black px-3 py-1.5 uppercase tracking-wider min-h-[32px] active:translate-y-0.5 transition-none disabled:opacity-50"
                    style={{ background: "black", color: "white", boxShadow: "2px 2px 0 black", fontFamily: FONT }}>
              {paying ? "…" : `PAY $${review.rewardUsdc}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Submit form ----
interface ReviewFormProps {
  contributorFid: number;
  contributorUsername: string;
  onReviewed: () => void;
}

function ReviewForm({ contributorFid, contributorUsername, onReviewed }: ReviewFormProps) {
  const [prUrl, setPrUrl] = useState("");
  const [contributionId, setContributionId] = useState("");
  const [state, setState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [result, setResult] = useState<AgentReview | null>(null);
  const [errMsg, setErrMsg] = useState("");

  const valid = prUrl.includes("github.com") && prUrl.includes("/pull/") && prUrl.startsWith("https://");

  async function handleSubmit() {
    if (!valid || state === "running") return;
    setState("running");
    try {
      const res = await fetch("/api/agent/verify-pr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contributionId: contributionId.trim() || `manual_${Date.now()}`,
          contributorFid, contributorUsername, prUrl: prUrl.trim(),
        }),
      });
      const data = (await res.json()) as { review?: AgentReview; error?: string };
      if (!res.ok || data.error) { setErrMsg(data.error ?? "Agent failed."); setState("error"); return; }
      setResult(data.review ?? null);
      setState("done");
      if (data.review?.verdict === "approved" && (data.review.rewardUsdc ?? 0) > 0) {
        await fetch("/api/agent/pay-contributor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reviewId: data.review.id, contributorFid, rewardUsdc: data.review.rewardUsdc }),
        });
      }
      onReviewed();
    } catch (e) { setErrMsg(String(e)); setState("error"); }
  }

  if (state === "done" && result) {
    return (
      <div className="border-2 border-black p-4 space-y-3"
           style={{ background: result.verdict === "approved" ? "#e6f9ee" : "#fff0f0", boxShadow: "4px 4px 0 black", fontFamily: FONT }}>
        <p className="text-base font-black text-black uppercase">
          {result.verdict === "approved" ? "✓ CONTRIBUTION APPROVED!" : "✕ CONTRIBUTION REJECTED"}
        </p>
        {result.verdict === "approved" && result.rewardUsdc > 0 && (
          <p className="text-xs font-black uppercase" style={{ color: PINK }}>${result.rewardUsdc} USDC REWARD BEING SENT</p>
        )}
        {result.reasoning && (
          <p className="text-xs font-bold text-black/70 italic leading-relaxed border-l-4 pl-3 border-black">
            &ldquo;{result.reasoning}&rdquo;
          </p>
        )}
        <button onClick={() => { setState("idle"); setPrUrl(""); setContributionId(""); setResult(null); }}
                className="w-full py-3 border-2 border-black font-black text-xs uppercase tracking-wider active:translate-y-0.5 transition-none"
                style={{ background: "white", boxShadow: "3px 3px 0 black", fontFamily: FONT }}>
          SUBMIT ANOTHER
        </button>
      </div>
    );
  }

  return (
    <div className="border-2 border-black bg-white p-4 space-y-3"
         style={{ boxShadow: "4px 4px 0 black", fontFamily: FONT }}>
      <p className="text-[9px] font-black tracking-[0.2em] uppercase" style={{ color: PINK }}>
        SUBMIT FOR AGENT REVIEW
      </p>

      <div>
        <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">
          GITHUB PR URL *
        </label>
        <input type="url" value={prUrl} onChange={(e) => setPrUrl(e.target.value)}
               placeholder="https://github.com/org/repo/pull/123"
               className="w-full border-2 border-black px-3 py-2.5 text-sm font-bold text-black bg-white focus:outline-none min-h-[44px]"
               style={{ fontFamily: FONT }} />
      </div>

      <div>
        <label className="text-[9px] font-black tracking-widest uppercase text-black/40 block mb-1.5">
          CONTRIBUTION ID <span className="font-normal normal-case">(optional)</span>
        </label>
        <input type="text" value={contributionId} onChange={(e) => setContributionId(e.target.value)}
               placeholder="Leave blank to submit directly"
               className="w-full border-2 border-black px-3 py-2.5 text-sm font-bold text-black bg-white focus:outline-none min-h-[44px]"
               style={{ fontFamily: FONT }} />
      </div>

      {state === "error" && (
        <div className="border-2 p-3" style={{ borderColor: PINK, background: "#fff0f0" }}>
          <p className="text-xs font-black" style={{ color: PINK }}>{errMsg}</p>
        </div>
      )}

      <button onClick={handleSubmit} disabled={!valid || state === "running"}
              className="w-full py-4 border-2 border-black font-black text-sm uppercase tracking-wider min-h-[52px] active:translate-y-0.5 transition-none disabled:opacity-50"
              style={{
                background: valid && state !== "running" ? "black" : "#ccc",
                color: "white",
                boxShadow: valid && state !== "running" ? `4px 4px 0 ${PINK}` : "none",
                fontFamily: FONT,
              }}>
        {state === "running" ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" />
            AGENT IS REVIEWING...
          </span>
        ) : "ASK THE AGENT"}
      </button>
    </div>
  );
}

// ---- Wallet Card ----
function AgentWalletCard() {
  const [balance, setBalance] = useState<number | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loadingBalance, setLoadingBalance] = useState(true);

  useEffect(() => {
    fetch("/api/agent/wallet-balance")
      .then((r) => r.json())
      .then((d: { balance: number | null; address: string | null }) => {
        setBalance(d.balance);
        setAddress(d.address);
      })
      .catch(() => {})
      .finally(() => setLoadingBalance(false));
  }, []);

  function copyAddress() {
    if (!address) return;
    navigator.clipboard.writeText(address).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="border-4 border-black" style={{ boxShadow: `6px 6px 0 ${PINK}`, fontFamily: FONT }}>
      {/* Card header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b-2 border-black bg-black">
        <p className="text-[9px] font-black tracking-[0.2em] text-white/50 uppercase">AGENT TREASURY</p>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: PINK }} />
          <span className="text-[9px] font-black text-white/60 uppercase tracking-wider">BASE NETWORK</span>
        </div>
      </div>

      {/* Low balance warning */}
      {!loadingBalance && balance !== null && balance < 5 && (
        <div className="flex items-center gap-2 px-3 py-2 border-b-2 border-black"
             style={{ background: "#fff8e6" }}>
          <span className="text-base shrink-0">⚠️</span>
          <p className="text-[10px] font-black text-black uppercase tracking-wide">
            LOW BALANCE — fund the wallet to keep rewards flowing
          </p>
        </div>
      )}

      {/* Balance */}
      <div className="px-4 py-4 border-b-2 border-black bg-white">
        <p className="text-[9px] font-black tracking-widest text-black/40 uppercase mb-1">USDC BALANCE</p>
        {loadingBalance ? (
          <div className="h-9 w-24 bg-black/10 animate-pulse" />
        ) : balance !== null ? (
          <div className="flex items-end gap-2">
            <p className={`text-3xl font-black leading-none`}
               style={{ color: balance < 5 ? "#f59e0b" : "black" }}>
              ${balance.toFixed(2)}
            </p>
            <p className="text-sm font-black text-black/40 mb-0.5 uppercase">USDC</p>
          </div>
        ) : (
          <p className="text-lg font-black text-black/30 uppercase">—</p>
        )}
      </div>

      {/* Address */}
      <div className="px-4 py-3 border-b-2 border-black" style={{ background: "#fafafa" }}>
        <p className="text-[9px] font-black tracking-widest text-black/40 uppercase mb-2">WALLET ADDRESS (BASE)</p>
        <div className="flex items-center gap-2">
          <p className="text-xs font-black text-black tracking-wider flex-1 min-w-0 truncate">
            {address ?? "Loading..."}
          </p>
          {address && (
            <button
              onClick={copyAddress}
              className="shrink-0 border-2 border-black px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider active:translate-y-0.5 transition-none min-h-[32px]"
              style={{
                background: copied ? PINK : "white",
                color: copied ? "white" : "black",
                boxShadow: "2px 2px 0 black",
              }}
            >
              {copied ? "✓ COPIED" : "COPY"}
            </button>
          )}
        </div>
      </div>

      {/* Funding instructions */}
      <div className="px-4 py-3" style={{ background: "white" }}>
        <p className="text-[9px] font-black tracking-[0.2em] uppercase mb-2" style={{ color: PINK }}>
          FUND THE AGENT
        </p>
        <p className="text-xs font-bold text-black/60 leading-relaxed">
          Projects send USDC to this address on Base. The agent uses that balance to automatically disburse rewards to contributors after approving their PRs.
        </p>
        <div className="mt-3 flex items-start gap-2.5">
          {[
            ["1", "Copy the address above"],
            ["2", "Send USDC on Base"],
            ["3", "Agent pays contributors"],
          ].map(([n, text]) => (
            <div key={n} className="flex-1 text-center">
              <div
                className="w-6 h-6 border-2 border-black flex items-center justify-center text-[10px] font-black mx-auto mb-1"
                style={{ background: PINK, color: "white" }}
              >
                {n}
              </div>
              <p className="text-[9px] font-black text-black/50 uppercase leading-tight">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- Main tab ----
const CREATOR_FID = parseInt(process.env["NEXT_PUBLIC_USER_FID"] ?? "0", 10);

export function AgentTab() {
  const { data: user } = useFarcasterUser();
  const [reviews, setReviews] = useState<AgentReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const isAdmin = !!user?.fid && (CREATOR_FID === 0 || user.fid === CREATOR_FID);

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await getAgentReviews(30);
      setReviews(data);
    } catch { /* ignore */ }
    finally { if (!silent) setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => load(true), 15_000);
    return () => clearInterval(t);
  }, [load]);

  async function handlePay(reviewId: string, contributorFid: number, rewardUsdc: number) {
    try {
      await fetch("/api/agent/pay-contributor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, contributorFid, rewardUsdc }),
      });
      await load(false);
    } catch { /* ignore */ }
  }

  const approved = reviews.filter((r) => r.verdict === "approved").length;
  const totalPaid = reviews.filter((r) => r.paymentStatus === "sent").reduce((s, r) => s + r.rewardUsdc, 0);

  return (
    <div className="flex-1 overflow-y-auto" style={{ fontFamily: FONT }}>
      {/* Header */}
      <div className="border-b-4 border-black px-4 pt-5 pb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-1">AI AGENT</p>
          <h1 className="text-2xl font-black text-black uppercase leading-none">
            THE <span style={{ color: PINK }}>ELARA</span> AGENT
          </h1>
          <p className="text-xs font-bold text-black/50 mt-1 uppercase tracking-wider">
            Verifies PRs, scores quality, pays contributors.
          </p>
        </div>
        <button onClick={() => load(false)}
                className="w-10 h-10 border-2 border-black flex items-center justify-center font-black text-lg active:translate-y-0.5 transition-none mt-1 shrink-0"
                style={{ boxShadow: "2px 2px 0 black" }}>
          ↻
        </button>
      </div>

      {/* Stats strip */}
      <div className="flex border-b-4 border-black">
        {[
          { value: reviews.length, label: "REVIEWS" },
          { value: approved, label: "APPROVED" },
          { value: `$${totalPaid.toFixed(0)}`, label: "PAID OUT" },
        ].map((s, i) => (
          <div key={s.label} className={`flex-1 py-3 text-center ${i < 2 ? "border-r-2 border-black" : ""}`}>
            <p className="text-xl font-black text-black">{s.value}</p>
            <p className="text-[8px] font-black tracking-widest text-black/40 uppercase">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="px-4 pt-4 pb-28 space-y-4">
        {/* Agent Wallet */}
        <AgentWalletCard />

        {/* Admin analytics button */}
        {isAdmin && (
          <button
            onClick={() => setShowAnalytics(true)}
            className="w-full py-3 border-2 border-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:translate-y-0.5 transition-none"
            style={{ background: "white", boxShadow: `3px 3px 0 ${PINK}`, fontFamily: FONT }}
          >
            📊 VIEW NETWORK ANALYTICS
          </button>
        )}

        {/* Submit form */}
        {user?.fid && (
          showForm ? (
            <>
              <ReviewForm contributorFid={user.fid} contributorUsername={user.username ?? `fid:${user.fid}`} onReviewed={() => load(true)} />
              <button onClick={() => setShowForm(false)}
                      className="w-full py-3 border-2 border-black font-black text-xs uppercase tracking-wider active:translate-y-0.5 transition-none"
                      style={{ background: "white", boxShadow: "3px 3px 0 black", fontFamily: FONT }}>
                CANCEL
              </button>
            </>
          ) : (
            <button onClick={() => setShowForm(true)}
                    className="w-full py-4 border-2 border-black font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 min-h-[56px] active:translate-y-0.5 transition-none"
                    style={{ background: "black", color: "white", boxShadow: `4px 4px 0 ${PINK}`, fontFamily: FONT }}>
              🤖 SUBMIT A PR FOR AGENT REVIEW
            </button>
          )
        )}

        {/* Explainer */}
        <div className="border-2 border-black p-4 space-y-2.5" style={{ background: "#fafafa" }}>
          <p className="text-[9px] font-black tracking-[0.2em] uppercase" style={{ color: PINK }}>HOW THE AGENT WORKS</p>
          {[
            ["1. VERIFY", "Fetches your PR from GitHub — checks it's real and merged"],
            ["2. ASSESS", "Claude reads the diff and scores code quality (1–10)"],
            ["3. REWARD", "Approved PRs get 1–5 USDC sent to your verified wallet"],
          ].map(([step, desc]) => (
            <div key={step} className="flex items-start gap-3">
              <span className="text-[9px] font-black w-16 shrink-0 mt-0.5 uppercase" style={{ color: PINK }}>{step}</span>
              <p className="text-xs font-bold text-black/60 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* Review history */}
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-7 h-7 border-2 border-black border-t-transparent animate-spin" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center border-2 border-black border-dashed">
            <span className="text-4xl mb-3">🤖</span>
            <p className="text-sm font-black text-black uppercase">NO REVIEWS YET</p>
            <p className="text-xs font-bold text-black/40 mt-1 max-w-[220px]">Submit a merged PR to have the agent verify and reward your contribution.</p>
          </div>
        ) : (
          <>
            <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase pt-1">RECENT REVIEWS</p>
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onPay={handlePay} canPay={isAdmin} />
            ))}
          </>
        )}
      </div>

      {showAnalytics && <AdminAnalyticsModal onClose={() => setShowAnalytics(false)} />}
    </div>
  );
}
