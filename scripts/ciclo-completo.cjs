#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node CommonJS script, run with `node`, not bundled */
/**
 * Full Bola 8 cycle on devnet with a throwaway burner (never the builder wallet):
 *   faucet -> createMarket "[XX] ..." (6 min) -> buy YES -> wait for end -> resolve YES -> claim.
 * Prints every tx signature with an explorer link and the SOL spent per step.
 *
 * Usage: node scripts/ciclo-completo.cjs [CO|VE|AR] [--fondos-solo]
 *   SOLANA_RPC_URL (server RPC, optional) is read from the environment or .env.local; it is never printed.
 */
const fs = require("fs");
const path = require("path");
const { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { PmAmmClient } = require("@pm-amm/sdk");

const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const FAUCET = "https://pm-amm-devnet.vercel.app/api/faucet";
const tx = (s) => `https://explorer.solana.com/tx/${s}?cluster=devnet`;

function rpcUrl() {
  if (process.env.SOLANA_RPC_URL) return process.env.SOLANA_RPC_URL;
  try {
    const env = fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf8");
    const m = /^SOLANA_RPC_URL="?([^"\n]+)"?/m.exec(env);
    if (m) return m[1];
  } catch {}
  return "https://api.devnet.solana.com";
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const code = (process.argv[2] || "CO").toUpperCase();
  if (!["VE", "CO", "AR"].includes(code)) throw new Error("país debe ser VE, CO o AR");
  const connection = new Connection(rpcUrl(), "confirmed");
  const kp = Keypair.generate();
  const sol = async () => (await connection.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  console.log(`burner ${kp.publicKey.toBase58()} (desechable, solo en memoria)`);

  // Funding: the pm-AMM faucet first; if it fails, our own /api/sponsor (plan B) on --sponsor <app url>.
  const pedir = async (url, payload) => {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const text = await r.text();
    let b = {};
    try { b = JSON.parse(text); } catch {}
    return { ok: r.ok, status: r.status, b };
  };
  let f = await pedir(FAUCET, { wallet: kp.publicKey.toBase58(), role: "player" });
  let fuente = "faucet pm-AMM";
  if (!f.ok) {
    const i = process.argv.indexOf("--sponsor");
    if (i < 0) throw new Error(`faucet ${f.status}: ${f.b.error || "sin detalle"} (usa --sponsor http://localhost:3000)`);
    console.log(`  faucet falló (HTTP ${f.status}); uso el plan B /api/sponsor`);
    f = await pedir(`${process.argv[i + 1]}/api/sponsor`, { wallet: kp.publicKey.toBase58() });
    fuente = "sponsor Bola 8";
    if (!f.ok) throw new Error(`sponsor ${f.status}: ${f.b.error || "sin detalle"}`);
  }
  await connection.confirmTransaction(f.b.signature, "confirmed");
  const s0 = await sol();
  console.log(`1 fondos   ok (${fuente}) · ${f.b.amount ?? f.b.usdc} mUSDC · SOL ${s0.toFixed(4)} · ${tx(f.b.signature)}`);
  if (process.argv.includes("--fondos-solo")) return;

  const provider = new AnchorProvider(connection, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const name = `[${code}] Prueba ciclo Bola 8 (6 min)`;
  const created = await client.send.createMarket({ name, durationSecs: 360, initialPriceBps: 5000, depositUsdc: 20 });
  const market = new PublicKey(String(created.marketPda));
  const s1 = await sol();
  console.log(`2 crear    ok · ${market.toBase58()} · costó ${(s0 - s1).toFixed(4)} SOL · ${tx(created.signature)}`);

  const buy = await client.send.swap(market, "usdcToYes", 5_000_000, 0);
  console.log(`3 comprar  ok · 5 mUSDC -> SÍ · ${tx(buy)}`);

  // Wait on the CHAIN clock, not this PC's: devnet's clock lags wall time (PROVEN: MarketNotExpired 6003 at +5 s).
  const m = await client.fetchMarket(market);
  const endTs = m.endTs.toNumber();
  const chainNow = async () => (await connection.getBlockTime(await connection.getSlot("confirmed"))) || 0;
  console.log(`4 esperar  ~${Math.max(0, endTs - Math.floor(Date.now() / 1000))} s hasta el cierre (reloj de la cadena)…`);
  while ((await chainNow()) <= endTs + 2) await sleep(10_000);

  let resolved = null;
  for (let i = 0; i < 12 && !resolved; i++) {
    try {
      resolved = await client.send.resolveMarket(market, "yes");
    } catch (e) {
      if (!String((e && e.message) || e).includes("MarketNotExpired")) throw e;
      await sleep(10_000);
    }
  }
  if (!resolved) throw new Error("la cadena no marcó el cierre en 2 minutos");
  console.log(`5 resolver ok · ganó SÍ · ${tx(resolved)}`);
  const claimed = await client.send.claimWinnings(market);
  console.log(`6 reclamar ok · ${tx(claimed)}`);
  console.log(`SOL final ${(await sol()).toFixed(4)} · mercado https://explorer.solana.com/address/${market.toBase58()}?cluster=devnet`);
}

main().catch((e) => {
  console.error(`ERROR: ${(e && e.message) || e}`.replace(/api-key=[^&\s"]+/g, "api-key=***"));
  process.exit(1);
});
