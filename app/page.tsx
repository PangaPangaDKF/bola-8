import Link from "next/link";
import { LandingPaises } from "@/components/LandingPaises";
import { Aviso, ComoFunciona, PorQueSolana } from "@/components/LandingInfo";

const FOCO =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <header className="mx-auto max-w-6xl px-5 pt-12 pb-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">
          Hackatón Solana · devnet · dinero de prueba
        </p>
        <h1 className="text-6xl font-black tracking-tight sm:text-8xl">
          Bola <span className="text-amber-400">8</span>
        </h1>
        <p className="mt-3 text-xl font-semibold text-slate-100 sm:text-2xl">
          Pregúntale a la Bola 8 de tu país.
        </p>
        <p className="mt-3 max-w-2xl text-lg text-slate-300">
          Mercados de predicción locales en un mapa, sobre Solana con pm-AMM (devnet).
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/mapa"
            className={`rounded-full bg-amber-400 px-6 py-3 text-center font-bold text-slate-950 transition hover:bg-amber-300 ${FOCO}`}
          >
            Abrir el mapa
          </Link>
          <Link
            href="/mapa"
            className={`rounded-full border border-slate-700 bg-slate-900/80 px-6 py-3 text-center font-semibold text-slate-100 transition hover:border-amber-400 hover:text-amber-300 ${FOCO}`}
          >
            Crear una predicción
          </Link>
        </div>
      </header>

      <main>
        <ComoFunciona />
        <LandingPaises />
        <PorQueSolana />
        <Aviso />
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-8 text-sm text-slate-400">
        <p>Bola 8 · Hackatón Solana 2026</p>
        <a
          href="https://github.com/PangaPangaDKF/bola-8"
          className={`rounded font-semibold text-amber-400 underline-offset-4 hover:underline ${FOCO}`}
        >
          Ver el código
        </a>
      </footer>
    </div>
  );
}
