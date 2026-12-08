import Link from "next/link";
import { Bola8 } from "@/components/Bola8";
import { MapaInicio } from "@/components/MapaInicio";
import { LandingPaises, conteoPorPais } from "@/components/LandingPaises";
import { Aviso, ComoFunciona, PorQueSolana } from "@/components/LandingInfo";

export default function Home() {
  const conteo = conteoPorPais();
  return (
    <>
      <main className="flex-1">
        {/* Hero: navy night band with the 8-ball (predictfully-style hero, Bola 8 identity). */}
        <section className="relative overflow-hidden bg-ink text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / 0.12) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-14 pt-10 sm:px-6 md:grid-cols-[1.15fr_0.85fr] md:pb-20 md:pt-16">
            <div className="anim-entrar text-center md:text-left">
              <p className="etiqueta text-sun">Bola 8 · Solana</p>
              <h1 className="mt-4 font-display text-[2.6rem] leading-[1.02] sm:text-6xl lg:text-7xl">
                Elige el mercado. <span className="text-sun">Adivina.</span> Cobra.
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/80 md:mx-0">
                Adivina qué pasa en Venezuela, Colombia y Argentina: compra SÍ o NO y cobra si aciertas.
              </p>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:justify-start">
                <Link href="#mapa" className="btn btn-sol px-7 py-4 text-lg">
                  Elegir mercado
                </Link>
                <Link href="/pais/VE" className="btn btn-blanco px-7 py-4 text-lg">
                  Crear mi adivinanza
                </Link>
              </div>
            </div>
            <div className="flex flex-col items-center">
              <Bola8 tamano={300} />
              <p className="mt-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white/85">
                Tócala: ella adivina
              </p>
            </div>
          </div>
        </section>

        {/* The map is the main surface of the home page. */}
        <section id="mapa" aria-labelledby="mapa-titulo" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
          <p className="etiqueta text-deep">El mapa</p>
          <h2 id="mapa-titulo" className="mt-2 font-display text-3xl text-ink sm:text-4xl">
            Elige tu país
          </h2>
          <p className="mt-2 max-w-2xl text-muted">Toca un país en verde para ver sus mercados o crear tu adivinanza.</p>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="anim-entrar min-w-0 overflow-hidden rounded-[2rem] bg-ink p-3 shadow-[0_8px_0_var(--color-noche)] sm:p-5">
              <MapaInicio conteo={conteo} />
            </div>
            <div className="flex min-w-0 flex-col gap-5">
              <LandingPaises />
              <div className="tarjeta anim-entrar p-5" style={{ animationDelay: "380ms" }}>
                <p className="font-extrabold text-ink">¿Tu pregunta no está?</p>
                <p className="mt-1 text-sm text-muted">Entra a tu país y crea tu adivinanza: en un minuto está en Solana y cualquiera puede comprar SÍ o NO.</p>
              </div>
              <dl className="anim-entrar grid grid-cols-3 gap-3" style={{ animationDelay: "460ms" }}>
                {[
                  { n: "3", t: "países" },
                  { n: "~1 s", t: "por compra" },
                  { n: "0 $", t: "dinero real" },
                ].map((d) => (
                  <div key={d.t} className="tarjeta p-4 text-center">
                    <dt className="sr-only">{d.t}</dt>
                    <dd className="font-display text-2xl text-ink">{d.n}</dd>
                    <dd className="mt-1 text-xs font-semibold text-muted">{d.t}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <ComoFunciona />
        <PorQueSolana />
        <Aviso />
      </main>

      <footer className="bg-ink text-white/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm sm:px-6">
          <p>
            <span className="font-display text-white">BOLA 8</span> · Hackatón Solana 2026 · devnet
          </p>
          <a
            href="https://github.com/PangaPangaDKF/bola-8"
            className="inline-flex min-h-11 items-center rounded-full font-semibold text-sun underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-sky"
          >
            Ver el código
          </a>
        </div>
      </footer>
    </>
  );
}
