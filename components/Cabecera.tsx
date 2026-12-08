import Link from "next/link";
import { Bandera } from "@/components/Bandera";
import { Bola8Logo } from "@/components/Bola8";

const PAISES = [
  { code: "VE", nombre: "Venezuela" },
  { code: "CO", nombre: "Colombia" },
  { code: "AR", nombre: "Argentina" },
];

export function Cabecera() {
  return (
    <header className="sticky top-0 z-30 bg-sky/95 shadow-[0_1px_0_rgb(11_37_69/0.12)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-full focus-visible:outline-3 focus-visible:outline-ink" aria-label="Bola 8, inicio">
          <Bola8Logo className="h-9 w-9 drop-shadow-[0_2px_0_rgb(11_37_69/0.35)]" />
          <span className="font-display text-xl tracking-tight text-ink">BOLA 8</span>
        </Link>
        <nav aria-label="Países" className="flex items-center gap-1 sm:gap-2">
          {PAISES.map((p) => (
            <Link
              key={p.code}
              href={`/pais/${p.code}`}
              className="flex items-center gap-2 rounded-full px-2 py-1.5 text-sm font-bold text-ink transition hover:bg-white/60 focus-visible:outline-3 focus-visible:outline-ink sm:px-3"
            >
              <Bandera code={p.code} className="h-4 w-6" />
              <span className="hidden md:inline">{p.nombre}</span>
            </Link>
          ))}
        </nav>
        <span className="hidden rounded-full bg-white px-3 py-1.5 text-xs font-bold text-deep shadow-[inset_0_0_0_1.5px_var(--color-line)] sm:inline">
          Solana devnet
        </span>
      </div>
    </header>
  );
}
