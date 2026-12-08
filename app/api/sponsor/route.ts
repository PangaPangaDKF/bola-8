import { NextResponse } from "next/server";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  type Connection,
  type Keypair,
} from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { USDC_MINT } from "@/lib/config";
import { billeteraConstructora, conexionDevnet } from "@/lib/server/builder";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const runtime = "nodejs";

// Devnet test money only. Plan B for when the pm-AMM faucet is down (PROVEN 2026-12-08: HTTP 500):
// each burner gets SOL for fees/rent and mUSDC to trade or seed a market, once per hour, with
// per-instance caps (they reset when the server instance restarts: devnet demo, said in README).
const SOL_DROP = Math.round(0.05 * LAMPORTS_PER_SOL);
const SOL_MINIMO = 0.03 * LAMPORTS_PER_SOL; // enough to create one market (~0.028 SOL rent)
const SOL_TOPE = 3 * LAMPORTS_PER_SOL;
const USDC_DECIMALES = 6;
const USDC_DROP = 50 * 10 ** USDC_DECIMALES;
const USDC_MINIMO = 10 * 10 ** USDC_DECIMALES;
const USDC_TOPE = 5000 * 10 ** USDC_DECIMALES;

const ultimo = new Map<string, number>();
let solEntregado = 0;
let usdcEntregado = 0;

/** Send and confirm by polling (no websocket subscription on the server; see next.config.ts). */
async function enviarYConfirmar(connection: Connection, tx: Transaction, kp: Keypair): Promise<string> {
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.feePayer = kp.publicKey;
  tx.sign(kp);
  const signature = await connection.sendRawTransaction(tx.serialize(), { maxRetries: 3 });
  for (let i = 0; i < 40; i++) {
    const { value } = await connection.getSignatureStatuses([signature]);
    const st = value[0];
    if (st?.err) throw new Error("transacción fallida");
    if (st?.confirmationStatus === "confirmed" || st?.confirmationStatus === "finalized") return signature;
    if ((await connection.getBlockHeight("confirmed")) > lastValidBlockHeight) throw new Error("expiró");
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("sin confirmación");
}

async function saldoUsdc(connection: ReturnType<typeof conexionDevnet>, ata: PublicKey): Promise<number> {
  try {
    const b = await connection.getTokenAccountBalance(ata);
    return Number(b.value.amount);
  } catch {
    return 0; // no token account yet
  }
}

export async function POST(req: Request) {
  const limite = rateLimit(`sponsor:${clientIp(req)}`, 5, 60_000);
  if (!limite.ok) {
    return NextResponse.json(
      { error: "demasiadas solicitudes, espera un momento" },
      { status: 429, headers: { "Retry-After": String(limite.retryAfterSec) } },
    );
  }

  const kp = billeteraConstructora();
  if (!kp) return NextResponse.json({ error: "patrocinador no configurado" }, { status: 503 });

  let wallet: PublicKey;
  try {
    const body = (await req.json()) as { wallet?: string };
    wallet = new PublicKey(String(body.wallet));
  } catch {
    return NextResponse.json({ error: "billetera inválida" }, { status: 400 });
  }
  if (wallet.equals(kp.publicKey) || !PublicKey.isOnCurve(wallet.toBytes())) {
    return NextResponse.json({ error: "billetera inválida" }, { status: 400 });
  }

  const connection = conexionDevnet();
  const ataDestino = getAssociatedTokenAddressSync(USDC_MINT, wallet);
  const [sol, usdc] = await Promise.all([connection.getBalance(wallet), saldoUsdc(connection, ataDestino)]);
  if (sol >= SOL_MINIMO && usdc >= USDC_MINIMO) return NextResponse.json({ ok: true, omitido: "ya tiene saldo" });
  const darSol = sol < SOL_MINIMO && solEntregado + SOL_DROP <= SOL_TOPE;
  const darUsdc = usdc < USDC_MINIMO && usdcEntregado + USDC_DROP <= USDC_TOPE;
  if (!darSol && !darUsdc) return NextResponse.json({ error: "límite del demo alcanzado" }, { status: 429 });

  const clave = wallet.toBase58();
  if (Date.now() - (ultimo.get(clave) ?? 0) < 3_600_000) {
    return NextResponse.json({ error: "espera una hora" }, { status: 429 });
  }

  // Reserve the cooldown and the caps BEFORE sending, so parallel requests cannot all pass the checks.
  ultimo.set(clave, Date.now());
  if (darSol) solEntregado += SOL_DROP;
  if (darUsdc) usdcEntregado += USDC_DROP;
  try {
    const tx = new Transaction();
    if (darSol) tx.add(SystemProgram.transfer({ fromPubkey: kp.publicKey, toPubkey: wallet, lamports: SOL_DROP }));
    if (darUsdc) {
      const ataOrigen = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
      tx.add(
        createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, ataDestino, wallet, USDC_MINT),
        createTransferCheckedInstruction(ataOrigen, USDC_MINT, ataDestino, kp.publicKey, USDC_DROP, USDC_DECIMALES),
      );
    }
    const signature = await enviarYConfirmar(connection, tx, kp);
    return NextResponse.json({
      ok: true,
      signature,
      sol: darSol ? SOL_DROP / LAMPORTS_PER_SOL : 0,
      usdc: darUsdc ? USDC_DROP / 10 ** USDC_DECIMALES : 0,
    });
  } catch {
    // Not sent: give the reservation back.
    ultimo.delete(clave);
    if (darSol) solEntregado -= SOL_DROP;
    if (darUsdc) usdcEntregado -= USDC_DROP;
    return NextResponse.json({ error: "no se pudo enviar el saldo de prueba" }, { status: 502 });
  }
}
