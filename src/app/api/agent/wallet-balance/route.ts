/**
 * GET /api/agent/wallet-balance
 *
 * Returns the agent's USDC balance on Base from the Neynar server wallet.
 */

import { NextResponse } from "next/server";

const USDC_TOKEN_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

export async function GET() {
  const walletAddress = process.env["NEYNAR_WALLET_ADDRESS"];
  const apiKey = process.env["NEYNAR_API_KEY"];

  if (!walletAddress || !apiKey) {
    return NextResponse.json({ balance: null, address: walletAddress ?? null });
  }

  try {
    // Fetch token balances for the wallet via Neynar
    const res = await fetch(
      `https://api.neynar.com/v2/farcaster/wallet/balance?address=${walletAddress}&networks=base`,
      {
        headers: { "x-api-key": apiKey },
        next: { revalidate: 30 }, // cache 30s
      },
    );

    if (!res.ok) {
      return NextResponse.json({ balance: null, address: walletAddress });
    }

    const data = (await res.json()) as {
      balances?: {
        base?: {
          tokens?: { contract_address: string; balance: string; decimals: number }[];
          eth_balance?: string;
        };
      };
    };

    // Find USDC balance
    const tokens = data.balances?.base?.tokens ?? [];
    const usdcToken = tokens.find(
      (t) => t.contract_address.toLowerCase() === USDC_TOKEN_ADDRESS.toLowerCase(),
    );

    let usdcBalance: number | null = null;
    if (usdcToken) {
      // USDC has 6 decimals
      usdcBalance = parseFloat(usdcToken.balance) / Math.pow(10, usdcToken.decimals ?? 6);
    }

    return NextResponse.json({
      balance: usdcBalance,
      address: walletAddress,
    });
  } catch {
    return NextResponse.json({ balance: null, address: walletAddress });
  }
}
