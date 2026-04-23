"use client";

const PINK = "#FF375F";
const FONT = "Arial, sans-serif";

interface WalletSectionProps {
  fid: number;
  fullUser: { verifications?: string[] } | null;
}

export function WalletSection({ fullUser }: WalletSectionProps) {
  const wallets: string[] = fullUser?.verifications ?? [];

  return (
    <div className="border-b-4 border-black px-4 py-4" style={{ fontFamily: FONT }}>
      <p className="text-[9px] font-black tracking-[0.2em] text-black/40 uppercase mb-3">
        CONNECTED WALLETS
      </p>
      {wallets.length === 0 ? (
        <div className="text-center py-4 border-2 border-dashed border-black/20">
          <p className="text-xs font-black text-black/40 uppercase">NO WALLETS CONNECTED</p>
        </div>
      ) : (
        <div className="space-y-2">
          {wallets.map((address) => (
            <div
              key={address}
              className="flex items-center gap-2 border-2 border-black p-2"
              style={{ boxShadow: `2px 2px 0 ${PINK}` }}
            >
              <div
                className="w-2 h-2 shrink-0"
                style={{ background: PINK }}
              />
              <span className="text-xs font-bold text-black truncate font-mono">
                {address.slice(0, 6)}…{address.slice(-4)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
