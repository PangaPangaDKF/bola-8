const PASOS = [
  { n: 1, titulo: "Elige tu país", texto: "Toca tu país en el mapa y mira qué se pregunta por ahí." },
  {
    n: 2,
    titulo: "Crea o compra SÍ/NO",
    texto: "Crea tu predicción local o compra SÍ o NO en una que ya exista.",
  },
  {
    n: 3,
    titulo: "Al cierre, se resuelve",
    texto: "Quien la creó la resuelve con su fuente y los ganadores cobran.",
  },
] as const;

export function ComoFunciona() {
  return (
    <section aria-labelledby="como-titulo" className="mx-auto max-w-6xl px-5 py-10">
      <h2 id="como-titulo" className="text-2xl font-black tracking-tight sm:text-3xl">
        Cómo funciona
      </h2>
      <ol className="mt-6 grid gap-4 sm:grid-cols-3">
        {PASOS.map((p) => (
          <li key={p.n} className="rounded-3xl border border-slate-800 bg-slate-950/60 p-5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-lg font-black text-slate-950"
            >
              {p.n}
            </span>
            <h3 className="mt-3 text-lg font-bold text-slate-100">
              <span className="sr-only">Paso {p.n}: </span>
              {p.titulo}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{p.texto}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PorQueSolana() {
  return (
    <section aria-labelledby="solana-titulo" className="mx-auto max-w-6xl px-5 py-10">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/60 p-6">
        <h2 id="solana-titulo" className="text-2xl font-black tracking-tight sm:text-3xl">
          Por qué Solana y pm-AMM
        </h2>
        <ul className="mt-4 space-y-2 text-slate-300">
          <li>
            <strong className="text-amber-400">Rápido y barato:</strong> las comisiones son de
            centavos y una compra confirma en segundos.
          </li>
          <li>
            <strong className="text-amber-400">Siempre hay precio:</strong> un AMM cotiza SÍ y
            NO en todo momento, sin libro de órdenes ni contraparte esperando.
          </li>
        </ul>
      </div>
    </section>
  );
}

export function Aviso() {
  return (
    <section aria-labelledby="aviso-titulo" className="mx-auto max-w-6xl px-5 py-10">
      <div className="rounded-3xl border border-red-500/30 bg-red-500/5 p-6">
        <h2 id="aviso-titulo" className="text-lg font-bold text-red-300">
          Ojo: esto es una demo
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Funciona en devnet con dinero de prueba, sin valor real. Se crea una billetera
          desechable en tu navegador, y si borras los datos del navegador la pierdes. No es
          consejo financiero.
        </p>
      </div>
    </section>
  );
}
