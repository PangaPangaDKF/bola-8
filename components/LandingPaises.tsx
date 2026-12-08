import Link from "next/link";
import seeds from "@/data/seeds.json";

const PAISES_LANDING = [
  { code: "VE", nombre: "Venezuela", bandera: "🇻🇪" },
  { code: "CO", nombre: "Colombia", bandera: "🇨🇴" },
  { code: "AR", nombre: "Argentina", bandera: "🇦🇷" },
] as const;

export function LandingPaises() {
  return (
    <section aria-labelledby="paises-titulo" className="mx-auto max-w-6xl px-5 py-10">
      <h2 id="paises-titulo" className="text-2xl font-black tracking-tight sm:text-3xl">
        Tres países, una bola
      </h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {PAISES_LANDING.map((p) => {
          const ejemplo = seeds.find((s) => s.pais === p.code);
          return (
            <li key={p.code}>
              <Link
                href={`/pais/${p.code}`}
                className="flex h-full flex-col rounded-3xl border border-slate-800 bg-slate-950/60 p-5 transition hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                <span className="text-4xl" role="img" aria-label={`Bandera de ${p.nombre}`}>
                  {p.bandera}
                </span>
                <span className="mt-3 text-lg font-bold text-slate-100">{p.nombre}</span>
                {ejemplo ? (
                  <span className="mt-2 text-sm leading-relaxed text-slate-300">
                    “{ejemplo.pregunta}”
                  </span>
                ) : null}
                <span className="mt-4 text-sm font-semibold text-amber-400">
                  Ver mercados →
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
