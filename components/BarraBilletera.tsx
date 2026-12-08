"use client";

import type { Balances } from "@/lib/burner";
import type { BurnerStatus } from "@/lib/useBurnerWallet";

type Props = {
  publicKey: { toBase58: () => string } | null;
  balances: Balances | null;
  status: BurnerStatus;
  error: string | null;
};

export function BarraBilletera({ publicKey, balances, status, error }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm">
      <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-red-300">
        devnet · dinero de prueba
      </span>
      {status === "ready" && publicKey ? (
        <>
          <span className="text-slate-400">
            {publicKey.toBase58().slice(0, 4)}…{publicKey.toBase58().slice(-4)}
          </span>
          <span className="font-semibold text-lime-300">{balances?.sol.toFixed(3) ?? "…"} SOL</span>
          <span className="font-semibold text-amber-300">{balances?.usdc.toFixed(2) ?? "…"} mUSDC</span>
        </>
      ) : status === "error" ? (
        <span className="text-red-300">{error ?? "No se pudo preparar la billetera"}</span>
      ) : (
        <span className="text-slate-400">Preparando tu billetera de prueba…</span>
      )}
    </div>
  );
}
