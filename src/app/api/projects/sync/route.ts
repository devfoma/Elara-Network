import { NextRequest, NextResponse } from "next/server";
import { refreshAllProjectIssues } from "@/db/actions/project-actions";

export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await refreshAllProjectIssues();
  return NextResponse.json({ refreshed: results, timestamp: new Date().toISOString() });
}
