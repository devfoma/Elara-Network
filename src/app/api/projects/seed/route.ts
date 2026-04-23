import { NextResponse } from "next/server";
import { connection } from "@/neynar-db-sdk/src/db";
import { addCuratedProject } from "@/db/actions/project-actions";

async function ensureTable() {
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
}

export async function GET() {
  try {
    await ensureTable();

    await addCuratedProject({
      id: "eduvault",
      name: "EduVault",
      description:
        "Web3-powered, student-owned digital storage and marketplace platform. Store credentials, share academic work, and earn from your knowledge — all on-chain.",
      repositoryUrl: "https://github.com/Obiajulu-gif/eduvault",
      ownerUsername: "Obiajulu-gif",
      tags: ["JAVASCRIPT", "WEB3"],
      statusLabel: "OPEN SOURCE",
    });

    return NextResponse.json({ ok: true, message: "EduVault seeded with live issues" });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
