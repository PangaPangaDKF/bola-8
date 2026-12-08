"use client";

import { useEffect } from "react";
import { useBurnerWallet } from "./useBurnerWallet";

const SOL_BAJO = 0.01;
const USDC_BAJO = 10;

/**
 * Burner wallet for the demo + a top-up (devnet SOL and mUSDC) from our sponsor route whenever
 * the wallet is low, including when the pm-AMM faucet failed (status "error"; PROVEN down with
 * HTTP 500 on 2026-12-08). Devnet only.
 */
export function useDemoWallet() {
  const wallet = useBurnerWallet({ storageKey: "la-calle-sabe" });
  const { publicKey, balances, refresh, status } = wallet;
  const asentado = status === "ready" || status === "error";
  const bajo = !!balances && (balances.sol < SOL_BAJO || balances.usdc < USDC_BAJO);
  const pedir = asentado && bajo && !!publicKey;

  useEffect(() => {
    if (!pedir || !publicKey) return;
    let cancel = false;
    (async () => {
      try {
        const res = await fetch("/api/sponsor", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ wallet: publicKey.toBase58() }),
        });
        if (!cancel && res.ok) await refresh();
      } catch {
        // the UI keeps the low-balance state; trade/create buttons stay guarded
      }
    })();
    return () => {
      cancel = true;
    };
  }, [pedir, publicKey, refresh]);

  // The faucet failure leaves status "error"; once our top-up lands the wallet is usable.
  const fondeado = !!balances && balances.sol >= 0.003 && balances.usdc > 0;
  const rescatada = status === "error" && fondeado;
  return {
    ...wallet,
    status: rescatada ? ("ready" as const) : status,
    error: rescatada ? null : wallet.error,
  };
}
