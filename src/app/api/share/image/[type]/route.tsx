import { NextRequest } from "next/server";
import { publicConfig } from "@/config/public-config";
import {
  getShareImageResponse,
  parseNextRequestSearchParams,
} from "@/neynar-farcaster-sdk/nextjs";

// Cache for 1 hour - query strings create separate cache entries
export const revalidate = 3600;

const { appEnv, heroImageUrl, imageUrl } = publicConfig;

const showDevWarning = appEnv !== "production";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string }> },
) {
  const { type } = await params;

  const searchParams = parseNextRequestSearchParams(request);
  const username = searchParams.username ?? "";

  return getShareImageResponse(
    { type, heroImageUrl, imageUrl, showDevWarning },
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "flex-end",
        width: "100%",
        height: "100%",
        padding: 48,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          backgroundColor: "rgba(61, 42, 107, 0.92)",
          borderRadius: 24,
          padding: "32px 40px",
          boxShadow: "0 12px 48px rgba(61,42,107,0.5)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 4,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 20,
              height: 20,
              borderRadius: "50%",
              backgroundColor: "rgba(196,168,240,0.3)",
            }}
          />
          <div
            style={{
              display: "flex",
              fontSize: 14,
              fontWeight: "bold",
              color: "#c4a8f0",
              textTransform: "uppercase",
              letterSpacing: 3,
            }}
          >
            Elara Network
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 44,
            fontWeight: "bold",
            color: "white",
            lineHeight: 1.1,
          }}
        >
          View My Contributions
        </div>
        {username ? (
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "rgba(255,255,255,0.65)",
              marginTop: 2,
            }}
          >
            @{username}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
        <div
          style={{
            display: "flex",
            marginTop: 8,
            width: "100%",
            height: 1,
            backgroundColor: "rgba(196,168,240,0.25)",
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 15,
            color: "rgba(196,168,240,0.8)",
            letterSpacing: 1,
            marginTop: 2,
          }}
        >
          The Curated Developer Atelier
        </div>
      </div>
    </div>,
  );
}
