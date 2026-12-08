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
    <div className="tarjeta flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm">
      <span className="etiqueta rounded-full bg-ice px-3 py-1.5 text-deep">
        devnet · dinero de prueba
      </span>
      {status === "ready" && publicKey ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted">
            {publicKey.toBase58().slice(0, 4)}…{publicKey.toBase58().slice(-4)}
          </span>
          <span className="rounded-full bg-up-soft px-2.5 py-1 font-mono text-xs font-medium text-up">
            {balances?.sol.toFixed(3) ?? "…"} SOL
          </span>
          <span className="rounded-full bg-ice px-2.5 py-1 font-mono text-xs font-medium text-ink">
            {balances?.usdc.toFixed(2) ?? "…"} mUSDC
          </span>
        </div>
      ) : status === "error" ? (
        <span className="font-semibold text-down">{error ?? "No se pudo preparar la billetera"}</span>
      ) : (
        <span className="text-muted">Preparando tu billetera de prueba…</span>
      )}
    </div>
  );
}
