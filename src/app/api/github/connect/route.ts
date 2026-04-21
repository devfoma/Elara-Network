import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json({ error: "GitHub OAuth not configured" }, { status: 500 });
  }

  const fid = request.nextUrl.searchParams.get("fid");
  if (!fid) {
    return NextResponse.json({ error: "fid required" }, { status: 400 });
  }

  const state = Buffer.from(JSON.stringify({ fid })).toString("base64url");
  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin}/api/github/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    scope: "read:user public_repo",
    state,
  });

  return NextResponse.redirect(
    `https://github.com/login/oauth/authorize?${params.toString()}`,
  );
}
