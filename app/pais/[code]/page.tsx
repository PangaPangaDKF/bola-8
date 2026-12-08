"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { PmAmmClient } from "@pm-amm/sdk";
import { PROGRAM_ID, RPC, USDC_MINT } from "@/lib/config";
import { MERCADOS_SEED, PAISES, type Registro } from "@/lib/mercados";
import { marketState, fetchMarkets } from "@/lib/pm-amm-helpers";
import registroJson from "@/data/mercados.json";
import { esCodigo, type PrediccionGente } from "@/data/nichos";
import { CrearPrediccion } from "@/components/CrearPrediccion";
import { PrediccionesGente } from "@/components/PrediccionesGente";

type Estado = { pda: string; precio: number; resuelto: boolean; fin: Date } | { pda: string; error: string };

export default function PaisPage() {
  const { code } = useParams<{ code: string }>();
  const pais = PAISES.find((p) => p.code === code);
  const registro = registroJson as Registro;
  const seeds = useMemo(
    () => MERCADOS_SEED.filter((m) => m.pais === code || m.pais === "GLOBAL"),
    [code],
  );
  const [estados, setEstados] = useState<Record<string, Estado>>({});
  const [cargando, setCargando] = useState(true);
  const [nuevas, setNuevas] = useState<PrediccionGente[]>([]);

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const connection = new Connection(RPC, "confirmed");
        const client = PmAmmClient.readOnly(connection, PROGRAM_ID, USDC_MINT);
        const conPda = seeds
          .map((s) => ({ s, pda: registro[s.id]?.pda }))
          .filter((x): x is { s: (typeof seeds)[number]; pda: string } => Boolean(x.pda));
        const markets = await fetchMarkets(
          client,
          conPda.map((x) => new PublicKey(x.pda)),
        );
        if (cancel) return;
        const next: Record<string, Estado> = {};
        conPda.forEach((x, i) => {
          const m = markets[i];
          if (!m) {
            next[x.s.id] = { pda: x.pda, error: "sin datos" };
            return;
          }
          const st = marketState(m);
          next[x.s.id] = {
            pda: x.pda,
            precio: st.price,
            resuelto: st.resolved,
            fin: new Date(m.endTs.toNumber() * 1000),
          };
        });
        setEstados(next);
      } catch (e) {
        if (!cancel) {
          const msg = e instanceof Error ? e.message : String(e);
          setEstados(Object.fromEntries(seeds.map((s) => [s.id, { pda: "", error: msg }])));
        }
      } finally {
        if (!cancel) setCargando(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [seeds, registro]);

  if (!pais || !esCodigo(pais.code)) {
    return (
      <main className="min-h-screen bg-[#070b14] p-8 text-slate-100">
        <p>País desconocido.</p>
        <Link href="/mapa" className="text-amber-400">
          Volver al mapa
        </Link>
      </main>
    );
  }

  const codigo = pais.code;

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100">
      <header className="mx-auto max-w-4xl px-5 pt-10 pb-6">
        <Link href="/mapa" className="text-sm text-slate-400 hover:text-amber-300">
          ← Mapa
        </Link>
        <h1 className="mt-3 text-4xl font-black">
          {pais.bandera} {pais.nombre}
        </h1>
        <p className="mt-2 text-slate-300">
          🎱 Bola 8: lo que la gente de aquí sabe. Moneda local: {pais.moneda}. Mercados sobre
          pm-AMM (devnet).
        </p>
      </header>

      <section className="mx-auto grid max-w-4xl gap-4 px-5 pb-10">
        <CrearPrediccion
          code={codigo}
          nombrePais={pais.nombre}
          onCreado={(p) => setNuevas((prev) => [p, ...prev.filter((x) => x.pda !== p.pda)])}
        />
        <PrediccionesGente code={codigo} nuevas={nuevas} />
      </section>

      <section className="mx-auto grid max-w-4xl gap-4 px-5 pb-16">
        <h2 className="text-2xl font-black">Mercados destacados</h2>
        {seeds.map((s) => {
          const e = estados[s.id];
          const pda = e && "pda" in e ? e.pda : "";
          return (
            <article
              key={s.id}
              className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 transition hover:border-amber-500/50"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="max-w-xl text-lg font-bold">{s.pregunta}</h2>
                {e && "precio" in e ? (
                  <span className="rounded-full bg-amber-400/10 px-3 py-1 text-sm font-bold text-amber-300">
                    SÍ {(e.precio * 100).toFixed(0)}%
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-400">
                    {cargando ? "leyendo…" : "sin datos"}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-400">
                {e && "fin" in e
                  ? `Cierra ${e.fin.toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" })}${e.resuelto ? " · resuelto" : ""}`
                  : "Mercado en preparación"}
              </p>
              {pda ? (
                <Link
                  href={`/mercado/${pda}`}
                  className="mt-4 inline-block rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
                >
                  Operar →
                </Link>
              ) : null}
            </article>
          );
        })}

        {seeds.length === 0 ? <p className="text-slate-400">Todavía no hay mercados de este país.</p> : null}
      </section>
    </main>
  );
}
