"use client";

import { useEffect } from "react";
import { useBurnerWallet } from "./useBurnerWallet";

/**
 * Burner wallet for the demo + a devnet SOL top-up from our sponsor route when
 * the pm-AMM faucet has no SOL reserve. Devnet only.
 */
export function useDemoWallet() {
  const wallet = useBurnerWallet({ storageKey: "la-calle-sabe" });
  const { publicKey, balances, refresh, status } = wallet;
  const faltaSol = status === "ready" && !!balances && balances.sol < 0.003;

  useEffect(() => {
    if (!faltaSol || !publicKey) return;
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
        // the UI keeps the "sin SOL" state; the trade button stays disabled
      }
    })();
    return () => {
      cancel = true;
    };
  }, [faltaSol, publicKey, refresh]);

  return wallet;
}
