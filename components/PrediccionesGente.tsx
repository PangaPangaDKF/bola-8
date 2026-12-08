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
    <section aria-labelledby="gente-titulo" className="grid gap-3">
      <h2 id="gente-titulo" className="text-2xl font-black">
        Predicciones de la gente
      </h2>

      {carga.estado === "cargando" && lista.length === 0 ? (
        <p className="text-sm text-slate-400">Leyendo devnet…</p>
      ) : null}
      {carga.estado === "error" ? <p className="text-sm text-red-300">{carga.msg}</p> : null}
      {carga.estado === "ok" && lista.length === 0 ? (
        <p className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 text-slate-300">
          Todavía nadie creó una predicción aquí. ¡Sé el primero!
        </p>
      ) : null}

      {lista.map((p) => (
        <article
          key={p.pda}
          className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 transition hover:border-amber-500/50"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="max-w-xl text-lg font-bold">{p.pregunta}</h3>
            <span className="rounded-full bg-amber-400/10 px-3 py-1 text-sm font-bold text-amber-300">
              SÍ {(p.precio * 100).toFixed(0)}%
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-400">{estadoTexto(p)}</p>
          <Link
            href={`/mercado/${p.pda}`}
            className="mt-4 inline-block rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
          >
            Ver y operar →
          </Link>
        </article>
      ))}
    </section>
  );
}
