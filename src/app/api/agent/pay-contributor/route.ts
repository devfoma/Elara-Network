/**
 * POST /api/agent/pay-contributor
 *
 * Issues a USDC payment to a contributor via the Neynar server wallet.
 * Called automatically after an agent review is approved.
 *
 * Body: { reviewId, contributorFid, rewardUsdc }
 *
 * Security:
 * - rewardUsdc is capped server-side at 5 USDC regardless of input
 * - FID is resolved to a verified wallet address via Neynar user API
 * - reviewId is checked against DB to prevent double-payment
 */

import { NextResponse } from "next/server";
import {
  ensureAgentTable,
  updateAgentReview,
} from "@/db/actions/agent-actions";
import { connection } from "@/neynar-db-sdk/src/db";

// USDC on Base
const USDC_TOKEN_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const MAX_REWARD_USDC = 5;

function usdcToMicro(usdc: number): string {
  // USDC has 6 decimals
  const micro = Math.round(Math.min(usdc, MAX_REWARD_USDC) * 1_000_000);
  return micro.toString();
}

async function resolveWalletAddress(fid: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.neynar.com/v2/farcaster/user/bulk?fids=${fid}`,
      {
        headers: { "x-api-key": process.env["NEYNAR_API_KEY"]! },
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: {
        verified_addresses?: { eth_addresses?: string[] };
        custody_address?: string;
      }[];
    };
    const user = data.users?.[0];
    // Prefer first verified address, fall back to custody address
    return (
      user?.verified_addresses?.eth_addresses?.[0] ??
      user?.custody_address ??
      null
    );
  } catch {
    return null;
  }
}

async function sendUsdc(
  recipientAddress: string,
  amountMicro: string,
): Promise<{ txHash?: string; error?: string }> {
  try {
    const res = await fetch("https://api.neynar.com/v2/farcaster/fungible/send", {
      method: "POST",
      headers: {
        "x-api-key": process.env["NEYNAR_API_KEY"]!,
        "x-wallet-id": process.env["NEYNAR_WALLET_ID"]!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        recipients: [{ address: recipientAddress, amount: amountMicro }],
        token_address: USDC_TOKEN_ADDRESS,
        network: "base",
      }),
    });

    const data = (await res.json()) as { transaction?: { hash?: string }; hash?: string; error?: string };

    if (!res.ok) {
      return { error: data.error ?? `Payment API error ${res.status}` };
    }

    const txHash = data.transaction?.hash ?? data.hash ?? undefined;
    return { txHash };
  } catch (err) {
    return { error: String(err) };
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      reviewId: string;
      contributorFid: number;
      rewardUsdc: number;
    };

    const { reviewId, contributorFid, rewardUsdc } = body;

    if (!reviewId || !contributorFid || !rewardUsdc || rewardUsdc <= 0) {
      return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
    }

    await ensureAgentTable();

    // Check review exists and isn't already paid
    const rows = await connection<{ id: string; payment_status: string; verdict: string }[]>`
      SELECT id, payment_status, verdict FROM agent_reviews WHERE id = ${reviewId} LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    const row = rows[0];

    if (row.payment_status === "sent") {
      return NextResponse.json({ alreadyPaid: true, reviewId });
    }

    if (row.verdict !== "approved") {
      return NextResponse.json({ error: "Can only pay approved contributions" }, { status: 400 });
    }

    // Cap the reward
    const cappedReward = Math.min(rewardUsdc, MAX_REWARD_USDC);
    const amountMicro = usdcToMicro(cappedReward);

    // Resolve wallet address
    const walletAddress = await resolveWalletAddress(contributorFid);

    if (!walletAddress) {
      await updateAgentReview(reviewId, { paymentStatus: "failed" });
      return NextResponse.json(
        { error: "Contributor has no verified wallet address. Ask them to verify a wallet on Farcaster." },
        { status: 400 },
      );
    }

    // Mark as pending before sending
    await updateAgentReview(reviewId, { paymentStatus: "pending" });

    // Send USDC
    const result = await sendUsdc(walletAddress, amountMicro);

    if (result.error) {
      await updateAgentReview(reviewId, { paymentStatus: "failed" });
      return NextResponse.json(
        { error: `Payment failed: ${result.error}` },
        { status: 502 },
      );
    }

    // Mark as sent
    await updateAgentReview(reviewId, {
      paymentStatus: "sent",
      txHash: result.txHash,
    });

    return NextResponse.json({
      success: true,
      txHash: result.txHash,
      recipientAddress: walletAddress,
      amountUsdc: cappedReward,
    });
  } catch (err) {
    console.error("[agent/pay-contributor]", err);
    return NextResponse.json({ error: "Payment pipeline failed" }, { status: 500 });
  }
}
