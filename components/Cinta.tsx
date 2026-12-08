import Link from "next/link";
import seeds from "@/data/seeds.json";
import { Bandera } from "@/components/Bandera";

// Moving strip of open markets with small flags (like predictfully's market strip). Pure CSS marquee:
// the list is rendered twice and slides by -50%, pauses on hover/focus, stops with reduced motion.
export function Cinta() {
  const items = seeds.filter((s) => s.pais !== "GLOBAL");
  const vuelta = [...items, ...items];
  return (
    <div className="cinta relative overflow-hidden bg-noche text-white" aria-label="Mercados abiertos">
      <ul className="cinta-pista flex w-max items-center gap-8 py-2.5 pl-8">
        {vuelta.map((m, i) => (
          <li key={`${m.id}-${i}`} aria-hidden={i >= items.length ? "true" : undefined}>
            <Link
              href={`/pais/${m.pais}`}
              tabIndex={i >= items.length ? -1 : undefined}
              className="flex items-center gap-2.5 whitespace-nowrap text-sm font-semibold text-white/85 transition-colors hover:text-sun"
            >
              <Bandera code={m.pais} className="h-3.5 w-5" />
              <span>{m.pregunta}</span>
              <span aria-hidden="true" className="text-sun">●</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
