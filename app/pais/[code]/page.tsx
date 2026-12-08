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
import { Bandera } from "@/components/Bandera";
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
  const [creandoEn, setCreandoEn] = useState<string | null>(null);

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
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-12">
        <div className="tarjeta grid justify-items-start gap-4 p-6">
          <p className="text-lg font-bold text-ink">País desconocido.</p>
          <Link href="/" className="btn btn-sol min-h-11">
            Volver al mapa
          </Link>
        </div>
      </main>
    );
  }

  const codigo = pais.code;
  const creando = creandoEn === codigo;

  return (
    <main className="flex-1">
      <header className="rounded-b-[2rem] bg-ink text-white shadow-[0_12px_32px_rgb(11_37_69/0.14)]">
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-8 sm:px-6 sm:pt-7 sm:pb-10">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-sky transition hover:bg-white/10 hover:text-white focus-visible:outline-3 focus-visible:outline-sky"
          >
            ← Mapa
          </Link>
          <div className="mt-2 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-4">
                <Bandera code={pais.code} className="h-10 w-15 sm:h-12 sm:w-18" />
                <h1 className="font-display text-4xl tracking-tight text-white sm:text-5xl">
                  {pais.nombre}
                </h1>
              </div>
              <p className="mt-3 max-w-2xl text-sm text-ice/85 sm:text-base">
                Bola 8: lo que la gente de aquí sabe · Moneda local:{" "}
                <span className="font-mono text-sun">{pais.moneda}</span> · Mercados sobre pm-AMM (devnet).
              </p>
            </div>
            {!creando ? (
              <button
                type="button"
                onClick={() => setCreandoEn(codigo)}
                className="btn btn-sol min-h-11 w-full shrink-0 sm:w-auto"
              >
                + Crear predicción para {pais.nombre}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-8 pb-16 sm:px-6">
        <CrearPrediccion
          code={codigo}
          nombrePais={pais.nombre}
          abierto={creando}
          onCambiarAbierto={(v) => setCreandoEn(v ? codigo : null)}
          onCreado={(p) => setNuevas((prev) => [p, ...prev.filter((x) => x.pda !== p.pda)])}
        />

        <PrediccionesGente code={codigo} nuevas={nuevas} />

        <section className="grid gap-4">
          <h2 className="font-display text-2xl tracking-tight text-ink">Mercados destacados</h2>
          {seeds.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {seeds.map((s, i) => {
                const e = estados[s.id];
                const pda = e && "pda" in e ? e.pda : "";
                const pct = e && "precio" in e ? Math.min(100, Math.max(0, Math.round(e.precio * 100))) : null;
                return (
                  <article
                    key={s.id}
                    style={{ animationDelay: `${i * 60}ms` }}
                    className="tarjeta tarjeta-viva anim-entrar flex flex-col justify-between gap-4 p-5"
                  >
                    <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink">{s.pregunta}</h3>

                    <div className="grid gap-2">
                      <div className="flex items-baseline justify-between gap-2">
                        {pct !== null ? (
                          <>
                            <span className="font-mono text-3xl font-medium text-up">{pct}%</span>
                            <span className="etiqueta text-muted">SÍ</span>
                          </>
                        ) : (
                          <span className="font-mono text-sm text-muted">
                            {cargando ? "leyendo…" : "sin datos"}
                          </span>
                        )}
                      </div>
                      <div className="barra">
                        <span style={{ width: `${pct ?? 50}%`, opacity: pct === null ? 0.3 : 1 }} />
                      </div>
                      <p className="font-mono text-xs text-muted">
                        {e && "fin" in e
                          ? `Cierra ${e.fin.toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" })}${e.resuelto ? " · resuelto" : ""}`
                          : "Mercado en preparación"}
                      </p>
                    </div>

                    {pda ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <Link href={`/mercado/${pda}`} className="btn btn-si min-h-11 px-3 text-sm">
                          <span>SÍ</span>
                          {pct !== null ? <span className="font-mono">{pct}%</span> : null}
                        </Link>
                        <Link href={`/mercado/${pda}`} className="btn btn-no min-h-11 px-3 text-sm">
                          <span>NO</span>
                          {pct !== null ? <span className="font-mono">{100 - pct}%</span> : null}
                        </Link>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="tarjeta p-6 text-sm text-muted">Todavía no hay mercados de este país.</p>
          )}
        </section>
      </div>
    </main>
  );
}
