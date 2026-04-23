"use server";

import { connection } from "@/neynar-db-sdk/src/db";

// ---- Table bootstrap ----
// agent_reviews table managed via raw SQL to avoid drizzle-kit interactive prompts

export async function ensureAgentTable() {
  try {
    await connection`
      CREATE TABLE IF NOT EXISTS agent_reviews (
        id TEXT PRIMARY KEY,
        contribution_id TEXT NOT NULL,
        contributor_fid INTEGER NOT NULL,
        contributor_username TEXT NOT NULL,
        pr_url TEXT NOT NULL,
        pr_number INTEGER,
        repo_owner TEXT,
        repo_name TEXT,
        pr_title TEXT,
        pr_merged BOOLEAN,
        pr_additions INTEGER DEFAULT 0,
        pr_deletions INTEGER DEFAULT 0,
        issue_number INTEGER,
        verdict TEXT NOT NULL DEFAULT 'pending',
        reasoning TEXT,
        quality_score INTEGER,
        reward_usdc NUMERIC(10,2) DEFAULT 0,
        tx_hash TEXT,
        payment_status TEXT NOT NULL DEFAULT 'none',
        agent_model TEXT DEFAULT 'claude-3-5-haiku-20241022',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  } catch { /* already exists */ }
}

export interface AgentReview {
  id: string;
  contributionId: string;
  contributorFid: number;
  contributorUsername: string;
  prUrl: string;
  prNumber: number | null;
  repoOwner: string | null;
  repoName: string | null;
  prTitle: string | null;
  prMerged: boolean | null;
  prAdditions: number;
  prDeletions: number;
  issueNumber: number | null;
  verdict: "pending" | "approved" | "rejected" | "error";
  reasoning: string | null;
  qualityScore: number | null;
  rewardUsdc: number;
  txHash: string | null;
  paymentStatus: "none" | "pending" | "sent" | "failed";
  agentModel: string;
  createdAt: Date;
  updatedAt: Date;
}

interface AgentReviewRow {
  id: string;
  contribution_id: string;
  contributor_fid: number;
  contributor_username: string;
  pr_url: string;
  pr_number: number | null;
  repo_owner: string | null;
  repo_name: string | null;
  pr_title: string | null;
  pr_merged: boolean | null;
  pr_additions: number;
  pr_deletions: number;
  issue_number: number | null;
  verdict: string;
  reasoning: string | null;
  quality_score: number | null;
  reward_usdc: string;
  tx_hash: string | null;
  payment_status: string;
  agent_model: string;
  created_at: Date;
  updated_at: Date;
}

function rowToReview(r: AgentReviewRow): AgentReview {
  return {
    id: r.id,
    contributionId: r.contribution_id,
    contributorFid: r.contributor_fid,
    contributorUsername: r.contributor_username,
    prUrl: r.pr_url,
    prNumber: r.pr_number,
    repoOwner: r.repo_owner,
    repoName: r.repo_name,
    prTitle: r.pr_title,
    prMerged: r.pr_merged,
    prAdditions: r.pr_additions,
    prDeletions: r.pr_deletions,
    issueNumber: r.issue_number,
    verdict: r.verdict as AgentReview["verdict"],
    reasoning: r.reasoning,
    qualityScore: r.quality_score,
    rewardUsdc: parseFloat(r.reward_usdc),
    txHash: r.tx_hash,
    paymentStatus: r.payment_status as AgentReview["paymentStatus"],
    agentModel: r.agent_model,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function createAgentReview(input: {
  contributionId: string;
  contributorFid: number;
  contributorUsername: string;
  prUrl: string;
}): Promise<AgentReview> {
  await ensureAgentTable();
  const id = `ar_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const rows = await connection<AgentReviewRow[]>`
    INSERT INTO agent_reviews
      (id, contribution_id, contributor_fid, contributor_username, pr_url)
    VALUES (
      ${id}, ${input.contributionId}, ${input.contributorFid},
      ${input.contributorUsername}, ${input.prUrl}
    )
    RETURNING *
  `;
  return rowToReview(rows[0]);
}

export async function updateAgentReview(
  id: string,
  patch: Partial<{
    prNumber: number;
    repoOwner: string;
    repoName: string;
    prTitle: string;
    prMerged: boolean;
    prAdditions: number;
    prDeletions: number;
    issueNumber: number;
    verdict: string;
    reasoning: string;
    qualityScore: number;
    rewardUsdc: number;
    txHash: string;
    paymentStatus: string;
  }>,
): Promise<void> {
  // Use undefined checks (not ??) so numeric 0 values are preserved correctly
  const n = (v: number | undefined) => (v !== undefined ? v : null);
  const s = (v: string | undefined) => (v !== undefined ? v : null);
  const b = (v: boolean | undefined) => (v !== undefined ? v : null);

  await connection`
    UPDATE agent_reviews SET
      pr_number       = COALESCE(${n(patch.prNumber)}, pr_number),
      repo_owner      = COALESCE(${s(patch.repoOwner)}, repo_owner),
      repo_name       = COALESCE(${s(patch.repoName)}, repo_name),
      pr_title        = COALESCE(${s(patch.prTitle)}, pr_title),
      pr_merged       = COALESCE(${b(patch.prMerged)}, pr_merged),
      pr_additions    = COALESCE(${n(patch.prAdditions)}, pr_additions),
      pr_deletions    = COALESCE(${n(patch.prDeletions)}, pr_deletions),
      issue_number    = COALESCE(${n(patch.issueNumber)}, issue_number),
      verdict         = COALESCE(${s(patch.verdict)}, verdict),
      reasoning       = COALESCE(${s(patch.reasoning)}, reasoning),
      quality_score   = COALESCE(${n(patch.qualityScore)}, quality_score),
      reward_usdc     = COALESCE(${n(patch.rewardUsdc)}, reward_usdc),
      tx_hash         = COALESCE(${s(patch.txHash)}, tx_hash),
      payment_status  = COALESCE(${s(patch.paymentStatus)}, payment_status),
      updated_at      = NOW()
    WHERE id = ${id}
  `;
}

export async function getAgentReviews(limit = 30): Promise<AgentReview[]> {
  await ensureAgentTable();
  const rows = await connection<AgentReviewRow[]>`
    SELECT * FROM agent_reviews ORDER BY created_at DESC LIMIT ${limit}
  `;
  return rows.map(rowToReview);
}

export async function getAgentReviewByContribution(
  contributionId: string,
): Promise<AgentReview | null> {
  await ensureAgentTable();
  const rows = await connection<AgentReviewRow[]>`
    SELECT * FROM agent_reviews WHERE contribution_id = ${contributionId} LIMIT 1
  `;
  return rows.length > 0 ? rowToReview(rows[0]) : null;
}
