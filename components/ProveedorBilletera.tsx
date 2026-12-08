"use client";

import { useMemo, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import "@solana/wallet-adapter-react-ui/styles.css";
import { DEVNET } from "@/lib/burner";

/**
 * Browser wallets (Phantom, Solflare, Backpack…) are found through the Wallet Standard, so no adapter list is
 * needed. Without a connected wallet the app keeps using the funded burner (demo never blocks).
 */
export function ProveedorBilletera({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => [], []);
  return (
    <ConnectionProvider endpoint={DEVNET.rpc}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
