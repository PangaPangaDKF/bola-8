import "server-only";
import { Connection } from "@solana/web3.js";

// Server-side RPC URL: may hold a private provider key, so it is never sent
// to the client (no NEXT_PUBLIC_ fallback is ever echoed back in a response).
function rpcServidor(): string {
  return (
    process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.devnet.solana.com"
  );
}

let conexion: Connection | null = null;

/** One shared read connection per server instance. */
export function conexionLectura(): Connection {
  if (!conexion) conexion = new Connection(rpcServidor(), "confirmed");
  return conexion;
}
