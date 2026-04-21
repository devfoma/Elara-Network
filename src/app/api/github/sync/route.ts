import { NextRequest, NextResponse } from "next/server";
import { db } from "@/neynar-db-sdk/src/db";
import { githubConnections } from "@/db/schema";
import { saveGithubConnection } from "@/db/actions/github-actions";

interface GithubUser {
  id: number;
  login: string;
  avatar_url: string;
  public_repos: number;
  followers: number;
}

interface GithubRepo {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  fork: boolean;
}

async function fetchWithToken(url: string, token: string) {
  return fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
    next: { revalidate: 0 },
  });
}

async function refreshUser(
  fid: number,
  githubUsername: string,
  token: string,
) {
  const [userRes, reposRes] = await Promise.all([
    fetchWithToken(`https://api.github.com/users/${githubUsername}`, token),
    fetchWithToken(
      `https://api.github.com/users/${githubUsername}/repos?per_page=30&sort=pushed`,
      token,
    ),
  ]);

  if (!userRes.ok) throw new Error(`user fetch failed: ${userRes.status}`);
  const ghUser = (await userRes.json()) as GithubUser;

  const repos = reposRes.ok ? ((await reposRes.json()) as GithubRepo[]) : [];

  // Top languages
  const langCounts: Record<string, number> = {};
  const ownedRepos = repos.filter((r) => !r.fork);
  for (const repo of ownedRepos) {
    if (repo.language) langCounts[repo.language] = (langCounts[repo.language] ?? 0) + 1;
  }
  const topLanguages = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([l]) => l);

  // Top repos by stars
  const pinnedRepos = ownedRepos
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 4)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      description: r.description ?? "",
      stars: r.stargazers_count,
      language: r.language ?? "",
    }));

  // Commit + PR + Issue counts via Search API
  const [commitsRes, prsRes, issuesRes] = await Promise.all([
    fetchWithToken(
      `https://api.github.com/search/commits?q=author:${githubUsername}&per_page=1`,
      token,
    ),
    fetchWithToken(
      `https://api.github.com/search/issues?q=type:pr+author:${githubUsername}&per_page=1`,
      token,
    ),
    fetchWithToken(
      `https://api.github.com/search/issues?q=type:issue+author:${githubUsername}&per_page=1`,
      token,
    ),
  ]);

  const totalCommits = commitsRes.ok
    ? ((await commitsRes.json()) as { total_count: number }).total_count
    : 0;
  const totalPrs = prsRes.ok
    ? ((await prsRes.json()) as { total_count: number }).total_count
    : 0;
  const totalIssues = issuesRes.ok
    ? ((await issuesRes.json()) as { total_count: number }).total_count
    : 0;

  await saveGithubConnection({
    fid,
    githubUsername: ghUser.login,
    githubId: ghUser.id,
    avatarUrl: ghUser.avatar_url,
    publicRepos: ghUser.public_repos,
    followers: ghUser.followers,
    totalCommits,
    totalPrs,
    totalIssues,
    topLanguages,
    pinnedRepos,
  });
}

export async function GET(request: NextRequest) {
  // Protect with a simple shared secret
  const secret = request.nextUrl.searchParams.get("secret");
  if (
    process.env.CRON_SECRET &&
    secret !== process.env.CRON_SECRET
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // We store the GitHub token in the githubConnections table — but we don't
  // currently persist it. For this sync we use the public GitHub user endpoint
  // (no auth needed for public data). Pass a generic token if GITHUB_TOKEN is set.
  const token = process.env.GITHUB_TOKEN ?? "";

  const allConnections = await db.select().from(githubConnections);

  let succeeded = 0;
  let failed = 0;

  for (const conn of allConnections) {
    try {
      await refreshUser(conn.fid, conn.githubUsername, token);
      succeeded++;
    } catch (e) {
      console.error(`GitHub sync failed for fid=${conn.fid}:`, e);
      failed++;
    }
    // Small delay to respect GitHub rate limits
    await new Promise((r) => setTimeout(r, 500));
  }

  return NextResponse.json({
    synced: succeeded,
    failed,
    total: allConnections.length,
    timestamp: new Date().toISOString(),
  });
}
