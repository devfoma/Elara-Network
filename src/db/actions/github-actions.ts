"use server";

import { db } from "@/neynar-db-sdk/src/db";
import { githubConnections } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface SaveGithubConnectionInput {
  fid: number;
  githubUsername: string;
  githubId: number;
  avatarUrl: string;
  publicRepos: number;
  followers: number;
  totalCommits: number;
  totalPrs: number;
  totalIssues: number;
  topLanguages: string[];
  pinnedRepos: {
    name: string;
    url: string;
    description: string;
    stars: number;
    language: string;
  }[];
}

export async function saveGithubConnection(input: SaveGithubConnectionInput) {
  const values = {
    fid: input.fid,
    githubUsername: input.githubUsername,
    githubId: input.githubId,
    avatarUrl: input.avatarUrl,
    publicRepos: input.publicRepos,
    followers: input.followers,
    totalCommits: input.totalCommits,
    totalPrs: input.totalPrs,
    totalIssues: input.totalIssues,
    topLanguages: JSON.stringify(input.topLanguages),
    pinnedRepos: JSON.stringify(input.pinnedRepos),
    lastSyncedAt: new Date(),
  };

  await db
    .insert(githubConnections)
    .values(values)
    .onConflictDoUpdate({
      target: githubConnections.fid,
      set: values,
    });
}

export async function getGithubConnections(fids: number[]) {
  if (fids.length === 0) return [];
  const rows = await db
    .select({
      fid: githubConnections.fid,
      githubUsername: githubConnections.githubUsername,
      avatarUrl: githubConnections.avatarUrl,
      topLanguages: githubConnections.topLanguages,
    })
    .from(githubConnections);

  const fidSet = new Set(fids);
  return rows
    .filter((r) => fidSet.has(r.fid))
    .map((r) => ({
      fid: r.fid,
      githubUsername: r.githubUsername,
      avatarUrl: r.avatarUrl,
      topLanguage: (() => {
        try {
          const langs = JSON.parse(r.topLanguages) as string[];
          return langs[0] ?? null;
        } catch {
          return null;
        }
      })(),
    }));
}

export async function getGithubConnection(fid: number) {
  const rows = await db
    .select()
    .from(githubConnections)
    .where(eq(githubConnections.fid, fid))
    .limit(1);

  if (rows.length === 0) return null;

  const row = rows[0];
  return {
    ...row,
    topLanguages: JSON.parse(row.topLanguages) as string[],
    pinnedRepos: JSON.parse(row.pinnedRepos) as {
      name: string;
      url: string;
      description: string;
      stars: number;
      language: string;
    }[],
  };
}
