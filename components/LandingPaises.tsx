import Link from "next/link";
import seeds from "@/data/seeds.json";
import { Bandera } from "@/components/Bandera";

export const PAISES_LANDING = [
  { code: "VE", nombre: "Venezuela", tema: "Apagones, Navidad y dólar" },
  { code: "CO", nombre: "Colombia", tema: "TRM, Liga BetPlay y la calle" },
  { code: "AR", nombre: "Argentina", tema: "Dólar MEP, IPC y fútbol" },
] as const;

export function conteoPorPais(): Record<string, number> {
  const c: Record<string, number> = {};
  for (const s of seeds) if (s.pais !== "GLOBAL") c[s.pais] = (c[s.pais] ?? 0) + 1;
  return c;
}

/** Country cards next to the map on the home page. */
export function LandingPaises() {
  const conteo = conteoPorPais();
  return (
    <ul className="grid min-w-0 grid-cols-1 gap-4">
      {PAISES_LANDING.map((p, i) => {
        const ejemplo = seeds.find((s) => s.pais === p.code);
        return (
          <li key={p.code} className="anim-entrar min-w-0" style={{ animationDelay: `${120 + i * 80}ms` }}>
            <Link
              href={`/pais/${p.code}`}
              className="tarjeta tarjeta-viva group flex items-center gap-4 p-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky sm:p-5"
            >
              <Bandera code={p.code} className="h-11 w-16" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="font-display text-lg text-ink">{p.nombre}</span>
                  <span className="font-mono text-xs text-muted">{conteo[p.code] ?? 0} abiertos</span>
                </span>
                <span className="block text-sm text-muted">{p.tema}</span>
                {ejemplo ? <span className="mt-1 block truncate text-sm font-semibold text-deep">“{ejemplo.pregunta}”</span> : null}
              </span>
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun font-display text-ink shadow-[0_3px_0_var(--color-sun-line)] transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
