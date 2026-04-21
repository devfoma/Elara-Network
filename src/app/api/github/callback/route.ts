import { NextRequest, NextResponse } from "next/server";
import { saveGithubConnection } from "@/db/actions/github-actions";

interface GithubUser {
  id: number;
  login: string;
  avatar_url: string;
  public_repos: number;
  followers: number;
  name: string | null;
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

async function fetchGithubUser(token: string): Promise<GithubUser> {
  const res = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });
  if (!res.ok) throw new Error("Failed to fetch GitHub user");
  return res.json() as Promise<GithubUser>;
}

async function fetchTopLanguages(
  login: string,
  token: string,
): Promise<string[]> {
  const res = await fetch(
    `https://api.github.com/users/${login}/repos?per_page=30&sort=pushed`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!res.ok) return [];
  const repos = (await res.json()) as GithubRepo[];
  const counts: Record<string, number> = {};
  for (const repo of repos) {
    if (!repo.fork && repo.language) {
      counts[repo.language] = (counts[repo.language] ?? 0) + 1;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lang]) => lang);
}

async function fetchPinnedRepos(
  login: string,
  token: string,
): Promise<{ name: string; url: string; description: string; stars: number; language: string }[]> {
  // Use REST repos endpoint (pinned repos require GraphQL; use top starred instead)
  const res = await fetch(
    `https://api.github.com/users/${login}/repos?per_page=6&sort=stars&direction=desc`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!res.ok) return [];
  const repos = (await res.json()) as GithubRepo[];
  return repos
    .filter((r) => !r.fork)
    .slice(0, 4)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      description: r.description ?? "",
      stars: r.stargazers_count,
      language: r.language ?? "",
    }));
}

async function fetchCommitCount(login: string, token: string): Promise<number> {
  // Search API: commits authored in the last year
  const since = new Date();
  since.setFullYear(since.getFullYear() - 1);
  const res = await fetch(
    `https://api.github.com/search/commits?q=author:${login}&per_page=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!res.ok) return 0;
  const data = (await res.json()) as { total_count: number };
  return data.total_count ?? 0;
}

async function fetchPRCount(login: string, token: string): Promise<number> {
  const res = await fetch(
    `https://api.github.com/search/issues?q=type:pr+author:${login}&per_page=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!res.ok) return 0;
  const data = (await res.json()) as { total_count: number };
  return data.total_count ?? 0;
}

async function fetchIssueCount(login: string, token: string): Promise<number> {
  const res = await fetch(
    `https://api.github.com/search/issues?q=type:issue+author:${login}&per_page=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!res.ok) return 0;
  const data = (await res.json()) as { total_count: number };
  return data.total_count ?? 0;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");

  if (!code || !state) {
    return redirectWithError("missing_params");
  }

  let fid: number;
  try {
    const decoded = JSON.parse(
      Buffer.from(state, "base64url").toString("utf8"),
    ) as { fid: string | number };
    fid = Number(decoded.fid);
    if (!fid || isNaN(fid)) throw new Error("invalid fid");
  } catch {
    return redirectWithError("invalid_state");
  }

  // Exchange code for token
  const tokenRes = await fetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    },
  );

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    error?: string;
  };

  if (!tokenData.access_token) {
    return redirectWithError("token_exchange_failed");
  }

  const token = tokenData.access_token;

  try {
    // First fetch the authenticated user to get their login
    const ghUser = await fetchGithubUser(token);

    // Then fetch all login-dependent data in parallel
    const [langs, pinned, commits, prs, issues] = await Promise.all([
      fetchTopLanguages(ghUser.login, token),
      fetchPinnedRepos(ghUser.login, token),
      fetchCommitCount(ghUser.login, token),
      fetchPRCount(ghUser.login, token),
      fetchIssueCount(ghUser.login, token),
    ]);

    await saveGithubConnection({
      fid,
      githubUsername: ghUser.login,
      githubId: ghUser.id,
      avatarUrl: ghUser.avatar_url,
      publicRepos: ghUser.public_repos,
      followers: ghUser.followers,
      totalCommits: commits,
      totalPrs: prs,
      totalIssues: issues,
      topLanguages: langs,
      pinnedRepos: pinned,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;
    const successUrl = new URL(appUrl);
    successUrl.searchParams.set("github_connected", "1");
    return NextResponse.redirect(successUrl.toString());
  } catch (e) {
    console.error("GitHub callback error:", e);
    return redirectWithError("server_error");
  }
}

function redirectWithError(reason: string): NextResponse {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3021";
  const url = new URL(appUrl);
  url.searchParams.set("github_error", reason);
  return NextResponse.redirect(url.toString());
}
