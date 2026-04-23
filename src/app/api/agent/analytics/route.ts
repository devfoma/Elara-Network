/**
 * GET /api/agent/analytics
 *
 * Admin-only stats for the Elara Network dashboard.
 * Returns real data from the database — no mocks.
 */

import { NextResponse } from "next/server";
import { db } from "@/neynar-db-sdk/src/db";
import { connection } from "@/neynar-db-sdk/src/db";
import { contributions, validations, reputation } from "@/db/schema";
import { sql, eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    // Total contributions by status
    const contribStats = await db
      .select({
        status: contributions.status,
        count: sql<number>`count(*)::int`,
      })
      .from(contributions)
      .groupBy(contributions.status);

    const totalContribs = contribStats.reduce((s, r) => s + r.count, 0);
    const validated = contribStats.find((r) => r.status === "validated")?.count ?? 0;
    const rejected = contribStats.find((r) => r.status === "rejected")?.count ?? 0;
    const pending = contribStats.find((r) => r.status === "pending")?.count ?? 0;

    // Total validations
    const [validationCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(validations);

    // Top contributors by rep score
    const topContributors = await db
      .select()
      .from(reputation)
      .orderBy(desc(reputation.score))
      .limit(5);

    // Agent stats (may not have table yet)
    let agentStats = {
      totalReviews: 0,
      approved: 0,
      rejected: 0,
      totalPaidUsdc: 0,
      pendingPayments: 0,
    };

    try {
      const [agentTotals] = await connection<{
        total: number;
        approved: number;
        rejected_count: number;
        paid_usdc: string;
        pending: number;
      }[]>`
        SELECT
          count(*)::int AS total,
          count(*) FILTER (WHERE verdict = 'approved')::int AS approved,
          count(*) FILTER (WHERE verdict = 'rejected')::int AS rejected_count,
          COALESCE(SUM(reward_usdc) FILTER (WHERE payment_status = 'sent'), 0)::text AS paid_usdc,
          count(*) FILTER (WHERE payment_status = 'pending')::int AS pending
        FROM agent_reviews
      `;
      if (agentTotals) {
        agentStats = {
          totalReviews: agentTotals.total,
          approved: agentTotals.approved,
          rejected: agentTotals.rejected_count,
          totalPaidUsdc: parseFloat(agentTotals.paid_usdc),
          pendingPayments: agentTotals.pending,
        };
      }
    } catch { /* table not yet created */ }

    // Recent activity — last 5 contributions
    const recentContribs = await db
      .select({
        id: contributions.id,
        title: contributions.title,
        status: contributions.status,
        submittedByUsername: contributions.submittedByUsername,
        submittedAt: contributions.submittedAt,
      })
      .from(contributions)
      .orderBy(desc(contributions.submittedAt))
      .limit(5);

    // Validation rate (approved / total with decisions)
    const decided = validated + rejected;
    const validationRate = decided > 0 ? Math.round((validated / decided) * 100) : 0;

    return NextResponse.json({
      contributions: { total: totalContribs, validated, rejected, pending, validationRate },
      validations: { total: validationCount?.count ?? 0 },
      agent: agentStats,
      topContributors: topContributors.map((r) => ({
        fid: r.fid,
        username: r.username,
        displayName: r.displayName,
        pfpUrl: r.pfpUrl,
        score: r.score,
        totalContributions: r.totalContributions,
        validatedContributions: r.validatedContributions,
      })),
      recentContribs: recentContribs.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        username: r.submittedByUsername,
        submittedAt: r.submittedAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("[agent/analytics]", err);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
