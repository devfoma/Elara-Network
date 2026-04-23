"use server";

import { connection } from "@/neynar-db-sdk/src/db";
import type { Project, ProjectIssue } from "@/features/elara/types";

// ---- Table bootstrap ----
// We manage this table with raw SQL so it doesn't go through drizzle-kit push
// (which requires interactive confirmation for new tables and hangs the dev server).

async function ensureTable() {
  try {
    await connection`
      CREATE TABLE IF NOT EXISTS curated_projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        repository_url TEXT NOT NULL,
        owner_username TEXT NOT NULL,
        owner_pfp TEXT NOT NULL DEFAULT '',
        tags TEXT NOT NULL DEFAULT '[]',
        stars INTEGER NOT NULL DEFAULT 0,
        forks INTEGER NOT NULL DEFAULT 0,
        open_issues INTEGER NOT NULL DEFAULT 0,
        contributor_count INTEGER NOT NULL DEFAULT 0,
        status_label TEXT NOT NULL DEFAULT 'OPEN SOURCE',
        issues_cache TEXT NOT NULL DEFAULT '[]',
        issues_cached_at TIMESTAMPTZ,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  } catch { /* table already exists or no DB */ }
}

// ---- GitHub issue fetcher ----

interface GithubIssue {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  labels: { name: string }[];
  state: string;
  pull_request?: unknown;
}

function guessDifficulty(labels: string[]): ProjectIssue["difficulty"] {
  const all = labels.join(" ").toLowerCase();
  if (all.includes("good first issue") || all.includes("beginner") || all.includes("starter")) return "beginner";
  if (all.includes("advanced") || all.includes("expert") || all.includes("hard")) return "advanced";
  return "intermediate";
}

async function fetchGithubIssues(repoUrl: string): Promise<ProjectIssue[]> {
  try {
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) return [];
    const [, owner, repo] = match;

    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/issues?state=open&per_page=30&sort=created&direction=desc`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          ...(process.env.GITHUB_TOKEN
            ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
            : {}),
        },
        next: { revalidate: 0 },
      },
    );

    if (!res.ok) return [];
    const data = (await res.json()) as GithubIssue[];

    return data
      .filter((i) => i.state === "open" && !i.pull_request)
      .slice(0, 20)
      .map((i) => {
        const labels = i.labels.map((l) => l.name);
        return {
          number: i.number,
          title: i.title,
          body: i.body ?? "",
          labels,
          url: i.html_url,
          difficulty: guessDifficulty(labels),
        };
      });
  } catch {
    return [];
  }
}

// ---- Row type ----

interface ProjectRow {
  id: string;
  name: string;
  description: string;
  repository_url: string;
  owner_username: string;
  owner_pfp: string;
  tags: string;
  stars: number;
  forks: number;
  open_issues: number;
  contributor_count: number;
  status_label: string;
  issues_cache: string;
  active: boolean;
}

function rowToProject(r: ProjectRow): Project {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    repositoryUrl: r.repository_url,
    ownerUsername: r.owner_username,
    ownerPfp: r.owner_pfp,
    tags: JSON.parse(r.tags) as string[],
    stars: r.stars,
    forks: r.forks,
    openIssues: r.open_issues,
    contributorCount: r.contributor_count,
    status: "stable" as const,
    statusLabel: r.status_label,
    issues: JSON.parse(r.issues_cache) as ProjectIssue[],
  };
}

// ---- Seed EduVault ----

async function ensureSeeded() {
  const rows = await connection<{ id: string }[]>`
    SELECT id FROM curated_projects WHERE id = 'eduvault' LIMIT 1
  `;
  if (rows.length === 0) {
    // Insert with empty issues cache — will be populated on first refresh
    await connection`
      INSERT INTO curated_projects
        (id, name, description, repository_url, owner_username, owner_pfp, tags, stars, forks, open_issues, contributor_count, status_label, issues_cache, active)
      VALUES (
        'eduvault',
        'EduVault',
        'Web3-powered, student-owned digital storage and marketplace platform. Store credentials, share academic work, and earn from your knowledge — all on-chain.',
        'https://github.com/Obiajulu-gif/eduvault',
        'Obiajulu-gif',
        'https://api.dicebear.com/7.x/avataaars/svg?seed=Obiajulu',
        '["JAVASCRIPT","WEB3"]',
        1, 2, 0, 3,
        'OPEN SOURCE',
        '[]',
        TRUE
      )
      ON CONFLICT (id) DO NOTHING
    `;
    // Kick off background issue fetch (non-blocking)
    refreshProjectIssues("eduvault").catch(() => {});
  }
}

// ---- Public actions ----

export async function getCuratedProjects(): Promise<Project[]> {
  try {
    await ensureTable();
    await ensureSeeded();
    const rows = await connection<ProjectRow[]>`
      SELECT * FROM curated_projects WHERE active = TRUE ORDER BY created_at ASC
    `;
    return rows.map(rowToProject);
  } catch {
    return [];
  }
}

export async function refreshProjectIssues(projectId: string): Promise<ProjectIssue[]> {
  const rows = await connection<{ repository_url: string }[]>`
    SELECT repository_url FROM curated_projects WHERE id = ${projectId} LIMIT 1
  `;
  if (rows.length === 0) return [];

  const issues = await fetchGithubIssues(rows[0].repository_url);

  await connection`
    UPDATE curated_projects
    SET issues_cache = ${JSON.stringify(issues)},
        issues_cached_at = NOW(),
        open_issues = ${issues.length}
    WHERE id = ${projectId}
  `;

  return issues;
}

export async function refreshAllProjectIssues() {
  await ensureTable();
  const rows = await connection<{ id: string; repository_url: string }[]>`
    SELECT id, repository_url FROM curated_projects WHERE active = TRUE
  `;
  const results: Record<string, number> = {};
  for (const row of rows) {
    const issues = await fetchGithubIssues(row.repository_url);
    await connection`
      UPDATE curated_projects
      SET issues_cache = ${JSON.stringify(issues)},
          issues_cached_at = NOW(),
          open_issues = ${issues.length}
      WHERE id = ${row.id}
    `;
    results[row.id] = issues.length;
    await new Promise((r) => setTimeout(r, 300));
  }
  return results;
}

export async function addCuratedProject(input: {
  id: string;
  name: string;
  description: string;
  repositoryUrl: string;
  ownerUsername: string;
  tags: string[];
  statusLabel?: string;
}) {
  await ensureTable();

  const issues = await fetchGithubIssues(input.repositoryUrl);

  let stars = 0, forks = 0;
  try {
    const match = input.repositoryUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (match) {
      const res = await fetch(
        `https://api.github.com/repos/${match[1]}/${match[2]}`,
        {
          headers: {
            Accept: "application/vnd.github+json",
            ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
          },
        },
      );
      if (res.ok) {
        const data = (await res.json()) as { stargazers_count: number; forks_count: number };
        stars = data.stargazers_count;
        forks = data.forks_count;
      }
    }
  } catch { /* ignore */ }

  await connection`
    INSERT INTO curated_projects
      (id, name, description, repository_url, owner_username, owner_pfp, tags, stars, forks, open_issues, contributor_count, status_label, issues_cache, issues_cached_at, active)
    VALUES (
      ${input.id},
      ${input.name},
      ${input.description},
      ${input.repositoryUrl},
      ${input.ownerUsername},
      ${"https://api.dicebear.com/7.x/avataaars/svg?seed=" + input.ownerUsername},
      ${JSON.stringify(input.tags)},
      ${stars},
      ${forks},
      ${issues.length},
      0,
      ${input.statusLabel ?? "OPEN SOURCE"},
      ${JSON.stringify(issues)},
      NOW(),
      TRUE
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      description = EXCLUDED.description,
      repository_url = EXCLUDED.repository_url,
      tags = EXCLUDED.tags,
      issues_cache = EXCLUDED.issues_cache,
      issues_cached_at = EXCLUDED.issues_cached_at,
      open_issues = EXCLUDED.open_issues,
      active = TRUE
  `;
}
