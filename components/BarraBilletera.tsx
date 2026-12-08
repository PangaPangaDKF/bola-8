"use client";

import dynamic from "next/dynamic";
import type { Balances } from "@/lib/burner";
import type { BurnerStatus } from "@/lib/useBurnerWallet";

// Rendered only in the browser: the wallet list exists only there (avoids a hydration mismatch).
const ETIQUETAS = {
  "change-wallet": "Cambiar billetera",
  connecting: "Conectando…",
  "copy-address": "Copiar dirección",
  copied: "Copiada",
  disconnect: "Desconectar",
  "has-wallet": "Conectar",
  "no-wallet": "Conectar billetera",
} as const;

export const BotonConectar = dynamic(
  () =>
    import("@solana/wallet-adapter-react-ui").then(({ BaseWalletMultiButton }) => {
      function Boton(props: { className?: string }) {
        return <BaseWalletMultiButton {...props} labels={ETIQUETAS} />;
      }
      return Boton;
    }),
  { ssr: false },
);

type Props = {
  publicKey: { toBase58: () => string } | null;
  balances: Balances | null;
  status: BurnerStatus;
  error: string | null;
  tipo?: "externa" | "prueba";
};

export function BarraBilletera({ publicKey, balances, status, error, tipo = "prueba" }: Props) {
  return (
    <div className="tarjeta flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 text-sm">
      <div className="flex flex-col gap-1">
        <span className="etiqueta w-fit rounded-full bg-ice px-3 py-1.5 text-deep">devnet · dinero de prueba</span>
        <span className="text-xs text-muted">
          {tipo === "externa" ? "Firmas con tu billetera (Phantom/Solflare en devnet)." : "Billetera de prueba en este navegador. Conecta la tuya si quieres."}
        </span>
      </div>
      {status === "ready" && publicKey ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted">
            {publicKey.toBase58().slice(0, 4)}…{publicKey.toBase58().slice(-4)}
          </span>
          <span className="rounded-full bg-up-soft px-2.5 py-1 font-mono text-xs font-medium text-up">
            {balances?.sol.toFixed(3) ?? "…"} SOL
          </span>
          <span className="rounded-full bg-ice px-2.5 py-1 font-mono text-xs font-medium text-ink">
            {balances?.usdc.toFixed(2) ?? "…"} USDC
          </span>
        </div>
      ) : status === "error" ? (
        <span className="font-semibold text-down">{error ?? "No se pudo preparar la billetera"}</span>
      ) : (
        <span className="text-muted">Preparando tu billetera…</span>
      )}
      <div className="caja-billetera">
        <BotonConectar />
      </div>
    </div>
  );
}
