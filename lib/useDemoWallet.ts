"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { useBurnerWallet } from "./useBurnerWallet";
import { createWalletClient, getBalances, type Balances } from "./burner";

const SOL_BAJO = 0.01;
const USDC_BAJO = 10;

/**
 * The wallet the app signs with:
 * - a connected browser wallet (Phantom, Solflare…) when the user connects one: every trade asks for approval;
 * - otherwise the burner in localStorage (signs silently, demo never blocks).
 * Either way, a low wallet is topped up with devnet SOL + mUSDC by our sponsor route (the pm-AMM faucet is down,
 * PROVEN HTTP 500 on 2026-12-08). Devnet only.
 */
export function useDemoWallet() {
  const burner = useBurnerWallet({ storageKey: "la-calle-sabe" });
  const externa = useAnchorWallet();
  const { connection } = burner;

  const clienteExterno = useMemo(
    () => (externa ? createWalletClient(connection, externa) : null),
    [connection, externa],
  );
  const pkExterna = externa?.publicKey ?? null;
  const [saldoExterno, setSaldoExterno] = useState<{ pk: string; b: Balances } | null>(null);

  const refrescarExterna = useCallback(async () => {
    if (!pkExterna) return;
    const b = await getBalances(connection, pkExterna);
    setSaldoExterno({ pk: pkExterna.toBase58(), b });
  }, [connection, pkExterna]);

  useEffect(() => {
    if (!pkExterna) return;
    let cancel = false;
    getBalances(connection, pkExterna)
      .then((b) => {
        if (!cancel) setSaldoExterno({ pk: pkExterna.toBase58(), b });
      })
      .catch(() => {
        // RPC hiccup: balances stay unknown, the buttons stay guarded
      });
    return () => {
      cancel = true;
    };
  }, [connection, pkExterna]);

  const usaExterna = !!externa && !!clienteExterno;
  const balancesExterna = saldoExterno && pkExterna && saldoExterno.pk === pkExterna.toBase58() ? saldoExterno.b : null;

  // The burner's own faucet failure leaves status "error"; once our top-up lands it is usable.
  const fondeado = !!burner.balances && burner.balances.sol >= 0.003 && burner.balances.usdc > 0;
  const rescatada = burner.status === "error" && fondeado;
  const activa = usaExterna
    ? {
        tipo: "externa" as const,
        publicKey: pkExterna,
        client: clienteExterno,
        balances: balancesExterna,
        status: balancesExterna ? ("ready" as const) : ("loading" as const),
        error: null,
        refresh: refrescarExterna,
      }
    : {
        tipo: "prueba" as const,
        publicKey: burner.publicKey,
        client: burner.client,
        balances: burner.balances,
        status: rescatada ? ("ready" as const) : burner.status,
        error: rescatada ? null : burner.error,
        refresh: burner.refresh,
      };

  // Sponsor top-up for whichever wallet is active.
  const asentado = activa.status === "ready" || activa.status === "error";
  const bajo = !!activa.balances && (activa.balances.sol < SOL_BAJO || activa.balances.usdc < USDC_BAJO);
  const destino = asentado && bajo ? activa.publicKey : null;
  const { refresh } = activa;
  useEffect(() => {
    if (!destino) return;
    let cancel = false;
    (async () => {
      try {
        const res = await fetch("/api/sponsor", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ wallet: destino.toBase58() }),
        });
        if (!cancel && res.ok) await refresh();
      } catch {
        // the UI keeps the low-balance state; trade/create buttons stay guarded
      }
    })();
    return () => {
      cancel = true;
    };
  }, [destino, refresh]);

  return { ...activa, connection };
}
