"use server";

import { db, connection } from "@/neynar-db-sdk/src/db";
import { contributions, validations } from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";

export interface AppNotification {
  id: string;
  type: "peer_approved" | "peer_rejected" | "contribution_validated" | "contribution_rejected" | "agent_approved" | "agent_paid";
  title: string;
  body: string;
  emoji: string;
  accentColor: string; // "green" | "red" | "pink" | "black"
  contributionId?: string;
  contributionTitle?: string;
  actorUsername?: string;
  rewardUsdc?: number;
  txHash?: string;
  createdAt: string;
  read: boolean;
}

export async function getNotifications(fid: number): Promise<AppNotification[]> {
  const notifs: AppNotification[] = [];

  try {
    // ── 1. Validations on the user's contributions ──
    // Get all contributions by this user
    const myContribs = await db
      .select({ id: contributions.id, title: contributions.title, status: contributions.status })
      .from(contributions)
      .where(eq(contributions.submittedByFid, fid))
      .orderBy(desc(contributions.submittedAt))
      .limit(30);

    if (myContribs.length > 0) {
      const contribIds = myContribs.map((c) => c.id);
      const myValidations = await db
        .select()
        .from(validations)
        .where(inArray(validations.contributionId, contribIds))
        .orderBy(desc(validations.createdAt))
        .limit(50);

      // Group by contribution to detect "contribution_validated" milestone
      const approvalsByContrib: Record<string, number> = {};
      for (const v of myValidations) {
        approvalsByContrib[v.contributionId] = (approvalsByContrib[v.contributionId] ?? 0) + (v.verdict === "approve" ? 1 : 0);
      }

      for (const v of myValidations) {
        const contrib = myContribs.find((c) => c.id === v.contributionId);
        if (!contrib) continue;

        if (v.verdict === "approve") {
          const approvals = approvalsByContrib[v.contributionId] ?? 0;
          if (approvals >= 3 && contrib.status === "validated") {
            // Emit a single "validated" notification instead of individual approvals
            // Only add once per contribution
            const already = notifs.find((n) => n.type === "contribution_validated" && n.contributionId === contrib.id);
            if (!already) {
              notifs.push({
                id: `validated_${contrib.id}`,
                type: "contribution_validated",
                title: "CONTRIBUTION VALIDATED",
                body: `Your PR "${contrib.title.slice(0, 60)}" earned 3 peer approvals and +20 REP`,
                emoji: "✓",
                accentColor: "green",
                contributionId: contrib.id,
                contributionTitle: contrib.title,
                actorUsername: v.validatorUsername,
                createdAt: v.createdAt.toISOString(),
                read: false,
              });
            }
          } else {
            notifs.push({
              id: `approval_${v.id}`,
              type: "peer_approved",
              title: "PEER APPROVED",
              body: `@${v.validatorUsername} approved "${contrib.title.slice(0, 50)}"${v.comment ? ` — "${v.comment.slice(0, 60)}"` : ""}`,
              emoji: "👍",
              accentColor: "green",
              contributionId: contrib.id,
              contributionTitle: contrib.title,
              actorUsername: v.validatorUsername,
              createdAt: v.createdAt.toISOString(),
              read: false,
            });
          }
        } else {
          if (contrib.status === "rejected") {
            const already = notifs.find((n) => n.type === "contribution_rejected" && n.contributionId === contrib.id);
            if (!already) {
              notifs.push({
                id: `rejected_${contrib.id}`,
                type: "contribution_rejected",
                title: "CONTRIBUTION REJECTED",
                body: `"${contrib.title.slice(0, 60)}" was rejected by peer review`,
                emoji: "✕",
                accentColor: "red",
                contributionId: contrib.id,
                contributionTitle: contrib.title,
                actorUsername: v.validatorUsername,
                createdAt: v.createdAt.toISOString(),
                read: false,
              });
            }
          } else {
            notifs.push({
              id: `rejection_${v.id}`,
              type: "peer_rejected",
              title: "PEER REJECTED",
              body: `@${v.validatorUsername} rejected "${contrib.title.slice(0, 50)}"${v.comment ? ` — "${v.comment.slice(0, 60)}"` : ""}`,
              emoji: "👎",
              accentColor: "red",
              contributionId: contrib.id,
              contributionTitle: contrib.title,
              actorUsername: v.validatorUsername,
              createdAt: v.createdAt.toISOString(),
              read: false,
            });
          }
        }
      }
    }

    // ── 2. Agent reviews for this user ──
    try {
      const agentRows = await connection<{
        id: string; verdict: string; reasoning: string | null;
        quality_score: number | null; reward_usdc: string;
        payment_status: string; tx_hash: string | null;
        pr_title: string | null; created_at: Date;
      }[]>`
        SELECT id, verdict, reasoning, quality_score, reward_usdc, payment_status, tx_hash, pr_title, created_at
        FROM agent_reviews
        WHERE contributor_fid = ${fid}
        ORDER BY created_at DESC
        LIMIT 20
      `;

      for (const r of agentRows) {
        const reward = parseFloat(r.reward_usdc);
        if (r.verdict === "approved") {
          notifs.push({
            id: `agent_${r.id}`,
            type: r.payment_status === "sent" ? "agent_paid" : "agent_approved",
            title: r.payment_status === "sent" ? "AGENT PAID YOU" : "AGENT APPROVED",
            body: r.payment_status === "sent"
              ? `${reward} USDC sent for "${(r.pr_title ?? "your PR").slice(0, 50)}" — quality ${r.quality_score}/10`
              : `"${(r.pr_title ?? "your PR").slice(0, 50)}" scored ${r.quality_score}/10 — ${reward > 0 ? `$${reward} USDC pending` : "no reward"}`,
            emoji: r.payment_status === "sent" ? "💸" : "🤖",
            accentColor: "pink",
            rewardUsdc: reward,
            txHash: r.tx_hash ?? undefined,
            createdAt: r.created_at.toISOString(),
            read: false,
          });
        }
      }
    } catch { /* agent_reviews table may not exist yet */ }

  } catch { /* DB not ready */ }

  // Sort by newest first, cap at 30
  return notifs
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 30);
}
