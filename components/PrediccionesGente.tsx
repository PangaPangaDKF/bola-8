"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CodigoPais, PrediccionGente } from "@/data/nichos";

type Props = { code: CodigoPais; nuevas: PrediccionGente[] };

type Carga = { estado: "cargando" } | { estado: "ok"; lista: PrediccionGente[] } | { estado: "error"; msg: string };

function estadoTexto(p: PrediccionGente): string {
  if (p.resuelto) return `Resuelto · ganó ${p.precio >= 0.5 ? "SÍ" : "NO"}`;
  const fin = new Date(p.endTs * 1000);
  if (fin.getTime() <= Date.now()) return "Cerrado · esperando que el creador resuelva";
  return `Cierra ${fin.toLocaleString("es-VE", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}`;
}

export function PrediccionesGente({ code, nuevas }: Props) {
  const [carga, setCarga] = useState<Carga>({ estado: "cargando" });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/mercados/${code}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { mercados?: PrediccionGente[]; error?: string };
        if (!res.ok || !Array.isArray(body.mercados)) {
          setCarga({ estado: "error", msg: body.error ?? "No se pudieron leer las predicciones." });
          return;
        }
        setCarga({ estado: "ok", lista: body.mercados });
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setCarga({ estado: "error", msg: e instanceof Error ? e.message : "Error de red." });
      });
    return () => ctrl.abort();
  }, [code]);

  const remotas = carga.estado === "ok" ? carga.lista : [];
  const vistas = new Set<string>();
  const lista = [...nuevas, ...remotas].filter((p) => {
    if (vistas.has(p.pda)) return false;
    vistas.add(p.pda);
    return true;
  });

  return (
    <section aria-labelledby="gente-titulo" className="grid gap-4">
      <h2 id="gente-titulo" className="font-display text-2xl tracking-tight text-ink">
        Predicciones de la gente
      </h2>

      {carga.estado === "cargando" && lista.length === 0 ? (
        <p className="tarjeta p-5 text-sm text-muted">Leyendo devnet…</p>
      ) : null}
      {carga.estado === "error" ? (
        <p className="tarjeta bg-down-soft p-5 text-sm font-semibold text-down">{carga.msg}</p>
      ) : null}
      {carga.estado === "ok" && lista.length === 0 ? (
        <p className="tarjeta p-6 text-sm font-medium text-muted">
          Todavía nadie creó una predicción aquí. ¡Sé el primero!
        </p>
      ) : null}

      {lista.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {lista.map((p, i) => {
            const pct = Math.min(100, Math.max(0, Math.round(p.precio * 100)));
            return (
              <article
                key={p.pda}
                style={{ animationDelay: `${i * 60}ms` }}
                className="tarjeta tarjeta-viva anim-entrar flex flex-col justify-between gap-4 p-5"
              >
                <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink">{p.pregunta}</h3>

                <div className="grid gap-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-3xl font-medium text-up">{pct}%</span>
                    <span className="etiqueta text-muted">SÍ</span>
                  </div>
                  <div className="barra">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                  <p className="font-mono text-xs text-muted">{estadoTexto(p)}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link href={`/mercado/${p.pda}`} className="btn btn-si min-h-11 px-3 text-sm">
                    <span>SÍ</span>
                    <span className="font-mono">{pct}%</span>
                  </Link>
                  <Link href={`/mercado/${p.pda}`} className="btn btn-no min-h-11 px-3 text-sm">
                    <span>NO</span>
                    <span className="font-mono">{100 - pct}%</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
