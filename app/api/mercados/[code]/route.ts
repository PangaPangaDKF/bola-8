import { NextResponse } from "next/server";
import type { GetProgramAccountsFilter } from "@solana/web3.js";
import { PmAmmClient, decodeName, type MarketAccount } from "@pm-amm/sdk";
import bs58 from "bs58";
import { PROGRAM_ID, USDC_MINT } from "@/lib/config";
import { marketState } from "@/lib/pm-amm-helpers";
import { conexionLectura } from "@/lib/server/rpc";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";
import {
  CODIGOS,
  esCodigo,
  separarNombre,
  type CodigoPais,
  type PrediccionGente,
} from "@/data/nichos";

export const runtime = "nodejs";

// Byte offset of Market.name, derived from the IDL (Borsh, no padding):
// 8 discriminator + authority 32 + marketId 8 + collateralMint 32 + yesMint 32
// + noMint 32 + vault 32 + startTs 8 + endTs 8 + lZero 16 + reserveYes 16
// + reserveNo 16 + lastAccrualTs 8 + cumYesPerShare 16 + cumNoPerShare 16
// + totalYesDistributed 8 + totalNoDistributed 8 + totalLpShares 16
// + resolved 1 + winningSide 1 + bump 1 = 315. Then name: [u8; 64].
const NAME_OFFSET = 315;

const FRESH_MS = 20_000;
const STALE_MS = 10 * 60_000;
const TIMEOUT_MS = 15_000;

type Datos = { at: number; porPais: Record<CodigoPais, PrediccionGente[]> };

let cache: Datos | null = null;
let enCurso: Promise<Datos> | null = null;

async function leerPais(client: PmAmmClient, code: CodigoPais): Promise<PrediccionGente[]> {
  const disc = client.program.idl.accounts.find((a) => a.name === "market")?.discriminator;
  if (!disc) throw new Error("IDL sin cuenta market");
  const prefijo = `[${code}] `;
  const filters: GetProgramAccountsFilter[] = [
    { memcmp: { offset: 0, bytes: bs58.encode(Uint8Array.from(disc)) } },
    { memcmp: { offset: NAME_OFFSET, bytes: bs58.encode(new TextEncoder().encode(prefijo)) } },
  ];
  const cuentas = await client.connection.getProgramAccounts(PROGRAM_ID, { filters });
  const ahora = Math.floor(Date.now() / 1000);
  const lista: { creadoTs: number; p: PrediccionGente }[] = [];
  for (const { pubkey, account } of cuentas) {
    try {
      const m = client.program.coder.accounts.decode<MarketAccount>("market", account.data);
      const partes = separarNombre(decodeName(m.name));
      if (!partes || partes.code !== code) continue;
      // Markets created by scripts/ciclo-completo.cjs (end-to-end test) are not shown to users.
      if (partes.pregunta.startsWith("Prueba ciclo")) continue;
      const st = marketState(m, ahora);
      lista.push({
        creadoTs: m.startTs.toNumber(),
        p: {
          pda: pubkey.toBase58(),
          pregunta: partes.pregunta,
          endTs: m.endTs.toNumber(),
          precio: st.price,
          resuelto: st.resolved,
          autoridad: m.authority.toBase58(),
        },
      });
    } catch {
      // not decodable with the current layout: skip it
    }
  }
  // Newest first.
  return lista.sort((a, b) => b.creadoTs - a.creadoTs).map((x) => x.p);
}

async function cargarTodo(): Promise<Datos> {
  const client = PmAmmClient.readOnly(conexionLectura(), PROGRAM_ID, USDC_MINT);
  const listas = await Promise.all(CODIGOS.map((c) => leerPais(client, c)));
  const porPais = { VE: listas[0], CO: listas[1], AR: listas[2] };
  return { at: Date.now(), porPais };
}

function conTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

async function obtener(): Promise<{ datos: Datos; stale: boolean }> {
  if (cache && Date.now() - cache.at < FRESH_MS) return { datos: cache, stale: false };
  if (!enCurso) {
    enCurso = conTimeout(cargarTodo(), TIMEOUT_MS)
      .then((d) => {
        cache = d;
        return d;
      })
      .finally(() => {
        enCurso = null;
      });
  }
  try {
    return { datos: await enCurso, stale: false };
  } catch (e) {
    if (cache && Date.now() - cache.at < STALE_MS) return { datos: cache, stale: true };
    throw e;
  }
}

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const limite = rateLimit(`mercados:${clientIp(req)}`, 30, 60_000);
  if (!limite.ok) {
    return NextResponse.json(
      { error: "Demasiadas consultas. Espera un momento." },
      { status: 429, headers: { "Retry-After": String(limite.retryAfterSec) } },
    );
  }

  const { code } = await ctx.params;
  if (!esCodigo(code)) {
    return NextResponse.json({ error: "País no válido (usa VE, CO o AR)." }, { status: 400 });
  }

  try {
    const { datos, stale } = await obtener();
    const headers: Record<string, string> = {
      "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
    };
    if (stale) headers["X-Cache"] = "STALE";
    return NextResponse.json({ mercados: datos.porPais[code] }, { headers });
  } catch {
    return NextResponse.json(
      { error: "No se pudo leer devnet ahora. Intenta en unos segundos." },
      { status: 503 },
    );
  }
}
