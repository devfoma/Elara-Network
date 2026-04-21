"use server";

import { db } from "@/neynar-db-sdk/src/db";
import {
  contributions,
  validations,
  reputation,
} from "@/db/schema";
import { eq, desc, ne, and, sql } from "drizzle-orm";
import type { ContributionType } from "@/features/elara/types";

// --- Types ---

export interface SubmitContributionInput {
  type: ContributionType;
  url: string;
  title: string;
  description?: string;
  repositoryUrl: string;
  tags?: string[];
  fid: number;
  username: string;
  pfpUrl: string;
}

export interface ValidateContributionInput {
  contributionId: string;
  verdict: "approve" | "reject";
  comment?: string;
  validatorFid: number;
  validatorUsername: string;
}

// --- Helpers ---

function extractRepoName(repoUrl: string): string {
  try {
    const parts = new URL(repoUrl).pathname.replace(/^\//, "").split("/");
    return parts.slice(0, 2).join("/") || repoUrl;
  } catch {
    return repoUrl;
  }
}

async function upsertReputation(
  fid: number,
  username: string,
  displayName: string,
  pfpUrl: string,
  scoreDelta: number,
  contribDelta = 0,
  validatedDelta = 0,
  validationDelta = 0,
) {
  const existing = await db
    .select()
    .from(reputation)
    .where(eq(reputation.fid, fid))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(reputation).values({
      fid,
      username,
      displayName,
      pfpUrl,
      score: Math.max(0, scoreDelta),
      totalContributions: contribDelta,
      validatedContributions: validatedDelta,
      totalValidations: validationDelta,
    });
  } else {
    await db
      .update(reputation)
      .set({
        username,
        displayName,
        pfpUrl,
        score: sql`${reputation.score} + ${scoreDelta}`,
        totalContributions: sql`${reputation.totalContributions} + ${contribDelta}`,
        validatedContributions: sql`${reputation.validatedContributions} + ${validatedDelta}`,
        totalValidations: sql`${reputation.totalValidations} + ${validationDelta}`,
        updatedAt: new Date(),
      })
      .where(eq(reputation.fid, fid));
  }
}

// --- Actions ---

export async function submitContribution(input: SubmitContributionInput) {
  const repoName = extractRepoName(input.repositoryUrl);

  const [row] = await db
    .insert(contributions)
    .values({
      type: input.type,
      url: input.url,
      title: input.title,
      description: input.description,
      repositoryName: repoName,
      repositoryUrl: input.repositoryUrl,
      submittedByFid: input.fid,
      submittedByUsername: input.username,
      submittedByPfp: input.pfpUrl,
      tags: JSON.stringify(input.tags ?? []),
    })
    .returning();

  // Award 5 rep for submitting
  await upsertReputation(input.fid, input.username, input.username, input.pfpUrl, 5, 1);

  return row;
}

export async function validateContribution(input: ValidateContributionInput) {
  // Check if already validated by this user
  const existing = await db
    .select()
    .from(validations)
    .where(
      and(
        eq(validations.contributionId, input.contributionId),
        eq(validations.validatorFid, input.validatorFid),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    throw new Error("You have already validated this contribution.");
  }

  // Fetch the contribution
  const [contribution] = await db
    .select()
    .from(contributions)
    .where(eq(contributions.id, input.contributionId))
    .limit(1);

  if (!contribution) throw new Error("Contribution not found.");
  if (contribution.submittedByFid === input.validatorFid) {
    throw new Error("You cannot validate your own contribution.");
  }

  // Insert validation record
  await db.insert(validations).values({
    contributionId: input.contributionId,
    validatorFid: input.validatorFid,
    validatorUsername: input.validatorUsername,
    verdict: input.verdict,
    comment: input.comment,
  });

  const newApprovals =
    contribution.peerApprovals + (input.verdict === "approve" ? 1 : 0);
  const newRejections =
    contribution.peerRejections + (input.verdict === "reject" ? 1 : 0);

  let newStatus = contribution.status;
  if (newApprovals >= 3) newStatus = "validated";
  else if (newRejections >= 2) newStatus = "rejected";

  await db
    .update(contributions)
    .set({
      peerApprovals: newApprovals,
      peerRejections: newRejections,
      status: newStatus,
    })
    .where(eq(contributions.id, input.contributionId));

  // Award rep: +5 for validator, +20 for submitter if newly validated
  await upsertReputation(
    input.validatorFid,
    input.validatorUsername,
    input.validatorUsername,
    "",
    5,
    0,
    0,
    1,
  );

  if (newStatus === "validated" && contribution.status !== "validated") {
    await upsertReputation(
      contribution.submittedByFid,
      contribution.submittedByUsername,
      contribution.submittedByUsername,
      contribution.submittedByPfp,
      20,
      0,
      1,
    );
  }

  return { newStatus, newApprovals, newRejections };
}

export async function getFeed(limit = 20) {
  const rows = await db
    .select()
    .from(contributions)
    .orderBy(desc(contributions.submittedAt))
    .limit(limit);

  return rows.map((r) => ({
    ...r,
    tags: JSON.parse(r.tags) as string[],
  }));
}

export async function getPendingForValidation(
  excludeFid: number,
  limit = 20,
) {
  const rows = await db
    .select()
    .from(contributions)
    .where(
      and(
        eq(contributions.status, "pending"),
        ne(contributions.submittedByFid, excludeFid),
      ),
    )
    .orderBy(desc(contributions.submittedAt))
    .limit(limit);

  // Filter out ones this user already validated
  const myValidations = await db
    .select({ contributionId: validations.contributionId })
    .from(validations)
    .where(eq(validations.validatorFid, excludeFid));

  const alreadyValidated = new Set(myValidations.map((v) => v.contributionId));

  return rows
    .filter((r) => !alreadyValidated.has(r.id))
    .map((r) => ({ ...r, tags: JSON.parse(r.tags) as string[] }));
}

export async function getLeaderboard(limit = 20) {
  return db
    .select()
    .from(reputation)
    .orderBy(desc(reputation.score))
    .limit(limit);
}

export async function getMyContributions(fid: number) {
  const rows = await db
    .select()
    .from(contributions)
    .where(eq(contributions.submittedByFid, fid))
    .orderBy(desc(contributions.submittedAt));

  return rows.map((r) => ({ ...r, tags: JSON.parse(r.tags) as string[] }));
}

export async function getMyReputation(fid: number) {
  const rows = await db
    .select()
    .from(reputation)
    .where(eq(reputation.fid, fid))
    .limit(1);
  return rows[0] ?? null;
}
