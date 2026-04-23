/**
 * POST /api/agent/verify-pr
 *
 * The Elara Agent pipeline:
 * 1. Parse the PR URL → extract owner/repo/pr-number
 * 2. Fetch PR metadata from GitHub (merged? title? issue link?)
 * 3. Fetch the PR diff (first 8 KB) from GitHub
 * 4. Ask Claude to assess code quality + decide approve/reject
 * 5. Persist verdict to agent_reviews table
 * 6. If approved → trigger payment
 *
 * Body: { contributionId, contributorFid, contributorUsername, prUrl }
 */

import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import {
  createAgentReview,
  updateAgentReview,
  getAgentReviewByContribution,
} from "@/db/actions/agent-actions";

// ---- GitHub helpers ----

interface GithubPR {
  number: number;
  title: string;
  state: string;
  merged: boolean;
  merged_at: string | null;
  additions: number;
  deletions: number;
  body: string | null;
  base: { repo: { full_name: string } };
  head: { ref: string };
  html_url: string;
  user: { login: string };
}

function parsePrUrl(url: string): { owner: string; repo: string; prNumber: number } | null {
  const m = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!m) return null;
  return { owner: m[1], repo: m[2], prNumber: parseInt(m[3], 10) };
}

async function fetchGithubPR(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<GithubPR | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "elara-network-agent",
  };
  if (process.env["GITHUB_TOKEN"]) {
    headers["Authorization"] = `Bearer ${process.env["GITHUB_TOKEN"]}`;
  }
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
    { headers },
  );
  if (!res.ok) return null;
  return res.json() as Promise<GithubPR>;
}

async function fetchPRDiff(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3.diff",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "elara-network-agent",
  };
  if (process.env["GITHUB_TOKEN"]) {
    headers["Authorization"] = `Bearer ${process.env["GITHUB_TOKEN"]}`;
  }
  try {
    // GitHub serves the diff when Accept: application/vnd.github.v3.diff is set
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
      { headers },
    );
    if (!res.ok) return "";
    const text = await res.text();
    // Truncate to 8 KB to stay within model context
    return text.slice(0, 8192);
  } catch {
    return "";
  }
}

// ---- Claude assessment ----

interface AgentVerdict {
  verdict: "approved" | "rejected";
  qualityScore: number; // 1–10
  rewardUsdc: number;   // 0 | 1 | 2 | 5
  reasoning: string;
}

async function assessWithClaude(input: {
  prTitle: string;
  prBody: string;
  diff: string;
  prMerged: boolean;
  additions: number;
  deletions: number;
  repoFullName: string;
}): Promise<AgentVerdict> {
  const client = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });

  const prompt = `You are the Elara Network agent — a senior engineer and code quality curator.

You are evaluating a GitHub Pull Request submitted to the Elara Network for reputation and token rewards.

## PR Details
- Repository: ${input.repoFullName}
- Title: ${input.prTitle}
- Description: ${input.prBody?.slice(0, 1000) || "(none)"}
- Status: ${input.prMerged ? "MERGED" : "OPEN / NOT MERGED"}
- Changes: +${input.additions} lines / -${input.deletions} lines

## Diff (truncated to 8 KB)
\`\`\`diff
${input.diff || "(diff unavailable)"}
\`\`\`

## Your Task
Assess this contribution and respond with a JSON object ONLY — no markdown, no explanation outside the JSON.

Rules:
- If the PR is NOT merged, reject it (contributors must merge before claiming)
- Score quality 1–10 based on: code clarity, meaningful change, proper commit hygiene, impact
- Assign reward: 0 USDC (rejected), 1 USDC (minor/trivial), 2 USDC (solid contribution), 5 USDC (excellent/complex)
- Keep reasoning concise (2-3 sentences max)

Respond with exactly:
{
  "verdict": "approved" | "rejected",
  "qualityScore": <1-10>,
  "rewardUsdc": <0 | 1 | 2 | 5>,
  "reasoning": "<2-3 sentence assessment>"
}`;

  const message = await client.messages.create({
    model: "claude-3-5-haiku-20241022",
    max_tokens: 512,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "{}";

  // Strip possible markdown code fences
  const cleaned = raw.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();

  try {
    const parsed = JSON.parse(cleaned) as AgentVerdict;
    return {
      verdict: parsed.verdict === "approved" ? "approved" : "rejected",
      qualityScore: Math.min(10, Math.max(1, Number(parsed.qualityScore) || 5)),
      rewardUsdc: [0, 1, 2, 5].includes(Number(parsed.rewardUsdc))
        ? Number(parsed.rewardUsdc)
        : 0,
      reasoning: String(parsed.reasoning || "Review complete."),
    };
  } catch {
    return {
      verdict: "rejected",
      qualityScore: 1,
      rewardUsdc: 0,
      reasoning: "Agent could not parse the PR. Please resubmit.",
    };
  }
}

// ---- Route handler ----

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      contributionId: string;
      contributorFid: number;
      contributorUsername: string;
      prUrl: string;
    };

    const { contributionId, contributorFid, contributorUsername, prUrl } = body;

    if (!contributionId || !contributorFid || !prUrl) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Idempotent — if already reviewed, return existing
    const existing = await getAgentReviewByContribution(contributionId);
    if (existing && existing.verdict !== "pending" && existing.verdict !== "error") {
      return NextResponse.json({ review: existing });
    }

    // Parse PR URL
    const parsed = parsePrUrl(prUrl);
    if (!parsed) {
      return NextResponse.json(
        { error: "Invalid GitHub PR URL. Must be https://github.com/owner/repo/pull/123" },
        { status: 400 },
      );
    }

    // Create or reuse review record
    const review = existing ?? await createAgentReview({
      contributionId,
      contributorFid,
      contributorUsername,
      prUrl,
    });

    // Step 1: Fetch PR from GitHub
    const pr = await fetchGithubPR(parsed.owner, parsed.repo, parsed.prNumber);

    if (!pr) {
      await updateAgentReview(review.id, {
        verdict: "error",
        reasoning: "GitHub PR not found. Check the URL and ensure the repository is public.",
        repoOwner: parsed.owner,
        repoName: parsed.repo,
        prNumber: parsed.prNumber,
      });
      return NextResponse.json({
        review: { ...review, verdict: "error", reasoning: "PR not found on GitHub." },
      });
    }

    await updateAgentReview(review.id, {
      prNumber: pr.number,
      repoOwner: parsed.owner,
      repoName: parsed.repo,
      prTitle: pr.title,
      prMerged: pr.merged,
      prAdditions: pr.additions,
      prDeletions: pr.deletions,
    });

    // Step 2: Fetch diff for Claude
    const diff = await fetchPRDiff(parsed.owner, parsed.repo, parsed.prNumber);

    // Step 3: Claude assessment
    const verdict = await assessWithClaude({
      prTitle: pr.title,
      prBody: pr.body ?? "",
      diff,
      prMerged: pr.merged,
      additions: pr.additions,
      deletions: pr.deletions,
      repoFullName: `${parsed.owner}/${parsed.repo}`,
    });

    // Step 4: Persist verdict
    await updateAgentReview(review.id, {
      verdict: verdict.verdict,
      reasoning: verdict.reasoning,
      qualityScore: verdict.qualityScore,
      rewardUsdc: verdict.rewardUsdc,
      paymentStatus: verdict.verdict === "approved" && verdict.rewardUsdc > 0 ? "pending" : "none",
    });

    const finalReview = {
      ...review,
      prNumber: pr.number,
      repoOwner: parsed.owner,
      repoName: parsed.repo,
      prTitle: pr.title,
      prMerged: pr.merged,
      prAdditions: pr.additions,
      prDeletions: pr.deletions,
      ...verdict,
      paymentStatus: verdict.verdict === "approved" && verdict.rewardUsdc > 0 ? "pending" : "none",
    };

    // Auto-trigger payment server-side so it fires even if user navigates away
    if (verdict.verdict === "approved" && verdict.rewardUsdc > 0) {
      const host = req.headers.get("host") ?? "localhost:3021";
      const protocol = host.startsWith("localhost") ? "http" : "https";
      fetch(`${protocol}://${host}/api/agent/pay-contributor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewId: review.id,
          contributorFid,
          rewardUsdc: verdict.rewardUsdc,
        }),
      }).catch(() => { /* fire-and-forget — client will poll for status */ });
    }

    return NextResponse.json({ review: finalReview });
  } catch (err) {
    console.error("[agent/verify-pr]", err);
    return NextResponse.json(
      { error: "Agent pipeline failed. Try again." },
      { status: 500 },
    );
  }
}
