#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node CommonJS script, run with `node`, not bundled */
// Create this project's seeded pm-AMM markets on devnet and record their PDAs.
// Idempotent: skips a seed already present in data/mercados.json.
// Run from web/: node scripts/crear-mercados.cjs
// The builder key is read from BUILDER_WALLET_PATH / BUILDER_WALLET_JSON and never printed.
const fs = require("fs");
const path = require("path");
const { Connection, Keypair, PublicKey } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { PmAmmClient } = require("@pm-amm/sdk");

const RPC = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const WALLET = process.env.BUILDER_WALLET_PATH || "/mnt/wsl/trabajo/la-calle-sabe/smoke/devnet-wallet.json";
const DATA = path.join(__dirname, "..", "data", "mercados.json");
const SEEDS = require(path.join(__dirname, "..", "data", "seeds.json"));

function loadWallet() {
  const raw = process.env.BUILDER_WALLET_JSON || fs.readFileSync(WALLET, "utf8");
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
}

function loadRegistry() {
  try {
    return JSON.parse(fs.readFileSync(DATA, "utf8"));
  } catch {
    return {};
  }
}

async function main() {
  const kp = loadWallet();
  const connection = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(connection, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const registry = loadRegistry();
  console.log(`builder ${kp.publicKey.toBase58()} · ${Object.keys(registry).length}/${SEEDS.length} ya creados`);

  for (const seed of SEEDS) {
    if (registry[seed.id]) {
      console.log(`skip  ${seed.id} (${registry[seed.id].pda})`);
      continue;
    }
    const bytes = Buffer.byteLength(seed.pregunta, "utf8");
    if (bytes < 1 || bytes > 64) throw new Error(`${seed.id}: name is ${bytes} bytes (1..64)`);
    const durationSecs = Math.max(300, Math.round(seed.dias * 86400));
    const { marketPda, signature } = await client.send.createMarket({
      name: seed.pregunta,
      durationSecs,
      initialPriceBps: seed.precioInicialBps,
      depositUsdc: seed.liquidezUsdc,
    });
    registry[seed.id] = {
      pda: String(marketPda),
      signature,
      endTs: Math.floor(Date.now() / 1000) + durationSecs,
      creado: new Date().toISOString(),
    };
    fs.writeFileSync(DATA, `${JSON.stringify(registry, null, 2)}\n`);
    console.log(`ok    ${seed.id} → ${marketPda} (${durationSecs}s)`);
  }
  console.log(`listo: ${Object.keys(registry).length} mercados en ${DATA}`);
}

main().catch((e) => {
  console.error(`ERROR: ${e.message || e}`);
  process.exit(1);
});
