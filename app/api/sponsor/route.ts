import { NextResponse } from "next/server";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { billeteraConstructora, conexionDevnet } from "@/lib/server/builder";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const runtime = "nodejs";

const DROP = Math.round(0.02 * LAMPORTS_PER_SOL);
const MAXIMO = 2 * LAMPORTS_PER_SOL;
const MINIMO = 0.005 * LAMPORTS_PER_SOL;

const ultimo = new Map<string, number>();
let entregado = 0;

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
  if (wallet.equals(kp.publicKey)) return NextResponse.json({ error: "billetera inválida" }, { status: 400 });

  const connection = conexionDevnet();
  const saldo = await connection.getBalance(wallet);
  if (saldo >= MINIMO) return NextResponse.json({ ok: true, omitido: "ya tiene SOL" });

  const clave = wallet.toBase58();
  if (Date.now() - (ultimo.get(clave) ?? 0) < 3_600_000) {
    return NextResponse.json({ error: "espera una hora" }, { status: 429 });
  }
  if (entregado + DROP > MAXIMO) {
    return NextResponse.json({ error: "límite del demo alcanzado" }, { status: 429 });
  }

  try {
    const tx = new Transaction().add(
      SystemProgram.transfer({ fromPubkey: kp.publicKey, toPubkey: wallet, lamports: DROP }),
    );
    const signature = await sendAndConfirmTransaction(connection, tx, [kp], { commitment: "confirmed" });
    ultimo.set(clave, Date.now());
    entregado += DROP;
    return NextResponse.json({ ok: true, signature, sol: 0.02 });
  } catch {
    return NextResponse.json({ error: "no se pudo enviar SOL" }, { status: 502 });
  }
}
