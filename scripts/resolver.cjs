#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node CommonJS script, run with `node`, not bundled */
// Resolve one seeded market with the builder wallet (server-side demo only).
// Usage: node scripts/resolver.cjs <marketPda> <yes|no>
const fs = require("fs");
const { Connection, Keypair, PublicKey } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { PmAmmClient } = require("@pm-amm/sdk");

const RPC = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const WALLET = process.env.BUILDER_WALLET_PATH || "/mnt/wsl/trabajo/la-calle-sabe/smoke/devnet-wallet.json";

async function main() {
  const [pdaArg, outcome] = process.argv.slice(2);
  if (!pdaArg || !["yes", "no"].includes(outcome)) {
    console.error("uso: node scripts/resolver.cjs <marketPda> <yes|no>");
    process.exit(2);
  }
  const raw = process.env.BUILDER_WALLET_JSON || fs.readFileSync(WALLET, "utf8");
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
  const connection = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(connection, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const market = new PublicKey(pdaArg);
  const m = await client.fetchMarket(market);
  if (!m) throw new Error("market not found");
  if (!m.resolved && m.endTs.toNumber() > Math.floor(Date.now() / 1000)) {
    throw new Error(`market ends at ${new Date(m.endTs.toNumber() * 1000).toISOString()}: not yet`);
  }
  const signature = await client.send.resolveMarket(market, outcome);
  console.log(`resolved ${pdaArg} = ${outcome}`);
  console.log(`tx https://explorer.solana.com/tx/${signature}?cluster=devnet`);
}

main().catch((e) => {
  console.error(`ERROR: ${e.message || e}`);
  process.exit(1);
});
