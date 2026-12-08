const PASOS = [
  { n: 1, titulo: "Elige tu país", texto: "Toca tu país en el mapa y mira qué se pregunta por ahí." },
  { n: 2, titulo: "Crea o compra SÍ / NO", texto: "Crea tu predicción local o compra SÍ o NO en una que ya exista." },
  { n: 3, titulo: "Al cierre, se resuelve", texto: "Quien la creó la resuelve con su fuente y los ganadores cobran." },
] as const;

export function ComoFunciona() {
  return (
    <section aria-labelledby="como-titulo" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <p className="etiqueta text-deep">Tres pasos</p>
      <h2 id="como-titulo" className="mt-2 font-display text-3xl text-ink sm:text-4xl">
        Cómo funciona
      </h2>
      <ol className="mt-8 grid gap-5 sm:grid-cols-3">
        {PASOS.map((p, i) => (
          <li key={p.n} className="tarjeta anim-entrar p-6" style={{ animationDelay: `${i * 80}ms` }}>
            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-sun font-display text-2xl text-ink shadow-[0_4px_0_var(--color-sun-line)]"
            >
              {p.n}
            </span>
            <h3 className="mt-5 text-xl font-extrabold text-ink">
              <span className="sr-only">Paso {p.n}: </span>
              {p.titulo}
            </h3>
            <p className="mt-2 leading-relaxed text-muted">{p.texto}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PorQueSolana() {
  const puntos = [
    { t: "Rápido y barato", d: "Las comisiones son de centavos y una compra confirma en segundos." },
    { t: "Siempre hay precio", d: "Un AMM cotiza SÍ y NO en todo momento, sin libro de órdenes ni contraparte esperando." },
    { t: "Sin instalar nada", d: "Al entrar se crea una billetera de prueba en tu navegador y recibe saldo de prueba." },
  ];
  return (
    <section aria-labelledby="solana-titulo" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-ink p-8 text-white sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky/20 blur-3xl" />
        <p className="etiqueta text-sky">Hecho sobre Solana · pm-AMM</p>
        <h2 id="solana-titulo" className="mt-2 font-display text-3xl sm:text-4xl">
          Por qué Solana
        </h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-3">
          {puntos.map((p) => (
            <li key={p.t}>
              <p className="text-lg font-extrabold text-sun">{p.t}</p>
              <p className="mt-1 leading-relaxed text-white/80">{p.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Aviso() {
  return (
    <section aria-labelledby="aviso-titulo" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div className="tarjeta flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:gap-6">
        <span className="etiqueta w-fit rounded-full bg-down-soft px-3 py-1.5 text-down">Demo</span>
        <div>
          <h2 id="aviso-titulo" className="font-extrabold text-ink">
            Ojo: esto es una demo con dinero de prueba
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Funciona en Solana devnet, sin valor real. La billetera desechable vive en tu navegador: si borras sus datos, la
            pierdes. No es consejo financiero.
          </p>
        </div>
      </div>
    </section>
  );
}
