import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { Connection, Keypair } from "@solana/web3.js";

export const RPC_SERVIDOR =
  process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.devnet.solana.com";

const RUTA_BILLETERA =
  process.env.BUILDER_WALLET_PATH || "/mnt/wsl/trabajo/la-calle-sabe/smoke/devnet-wallet.json";

/** Devnet builder keypair, server-side only. Never log or return it. */
export function billeteraConstructora(): Keypair | null {
  const raw =
    process.env.BUILDER_WALLET_JSON ||
    (existsSync(RUTA_BILLETERA) ? readFileSync(RUTA_BILLETERA, "utf8") : null);
  if (!raw) return null;
  try {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[]));
  } catch {
    return null;
  }
}

export function conexionDevnet(): Connection {
  return new Connection(RPC_SERVIDOR, "confirmed");
}
