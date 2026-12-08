"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapaMundo } from "@/components/MapaMundo";
import { PAISES } from "@/lib/mercados";

export default function Mapa() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100">
      <header className="mx-auto max-w-6xl px-5 pt-10 pb-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">
          Hackatón Solana · devnet · dinero de prueba
        </p>
        <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
          Bola <span className="text-amber-400">8</span>
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-slate-300">
          Mercados de predicción de tu país, en un mapa. Toca un país, opina sobre lo que
          sabes y ríete del oráculo. Hecho sobre pm-AMM en Solana.
        </p>
        <Link
          href="/"
          className="mt-3 inline-block rounded text-sm font-semibold text-slate-400 underline-offset-4 hover:text-amber-300 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          ← Volver al inicio
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="rounded-3xl border border-slate-800 bg-slate-950/60 p-3 shadow-2xl">
          <MapaMundo onPais={(code) => router.push(`/pais/${code}`)} />
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {PAISES.map((p) => (
            <button
              key={p.code}
              onClick={() => router.push(`/pais/${p.code}`)}
              className="rounded-full border border-slate-700 bg-slate-900/80 px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-amber-400 hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <span role="img" aria-label={`Bandera de ${p.nombre}`}>
                {p.bandera}
              </span>{" "}
              {p.nombre}
            </button>
          ))}
        </div>

        <p className="mt-8 max-w-3xl text-sm leading-relaxed text-slate-400">
          Los países en ámbar tienen mercados abiertos. Los mercados se resuelven a mano por
          quien los crea, con registro visible: no prometemos un oráculo mágico. Esto es una
          demo en devnet, con monedas de prueba, y no es consejo financiero.
        </p>
      </section>
    </main>
  );
}
