"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { PublicKey } from "@solana/web3.js";
import { decodeName, type MarketAccount, type Side } from "@pm-amm/sdk";
import { Bandera } from "@/components/Bandera";
import { BarraBilletera } from "@/components/BarraBilletera";
import { ReglasNicho } from "@/components/CrearPrediccion";
import { DEVNET_QUERY, EXPLORER } from "@/lib/config";
import { seedPorPda, type Registro } from "@/lib/mercados";
import { PERSONAJES } from "@/lib/personajes";
import { marketState, minOutput, quoteSwap } from "@/lib/pm-amm-helpers";
import { useDemoWallet } from "@/lib/useDemoWallet";
import registroJson from "@/data/mercados.json";
import { esCodigo, leerMetaRaw, parsearMeta, separarNombre } from "@/data/nichos";

const registro = registroJson as Registro;

function suscribirStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

export default function MercadoPage() {
  const { pda } = useParams<{ pda: string }>();
  const seed = useMemo(() => seedPorPda(pda, registro), [pda]);
  const { client, publicKey, balances, status, error: walletError, refresh, tipo } = useDemoWallet();
  const [market, setMarket] = useState<MarketAccount | null>(null);
  const [cantidad, setCantidad] = useState(5);
  const [aviso, setAviso] = useState<string | null>(null);
  const [firma, setFirma] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const metaRaw = useSyncExternalStore(suscribirStorage, () => leerMetaRaw(pda), () => null);
  const meta = useMemo(() => parsearMeta(metaRaw), [metaRaw]);

  const cargar = useCallback(async () => {
    if (!client) return;
    setMarket(await client.fetchMarket(new PublicKey(pda)));
  }, [client, pda]);

  useEffect(() => {
    if (!client) return;
    let cancel = false;
    Promise.resolve()
      .then(() => client.fetchMarket(new PublicKey(pda)))
      .then((m) => { if (!cancel) setMarket(m); })
      .catch((e: unknown) => { if (!cancel) setAviso(e instanceof Error ? e.message : String(e)); });
    return () => { cancel = true; };
  }, [client, pda]);

  const estado = market ? marketState(market) : null;
  const cotizacion = useMemo(() => {
    if (!market || !estado || estado.resolved || estado.expired || cantidad <= 0) return null;
    try {
      return quoteSwap(market, "usdcToYes", Math.round(cantidad * 1e6));
    } catch {
      return null;
    }
  }, [market, estado, cantidad]);

  async function operar() {
    if (!client || !cotizacion) return;
    setOcupado(true); setAviso(null); setFirma(null);
    try {
      const sig = await client.send.swap(new PublicKey(pda), "usdcToYes", Math.round(cantidad * 1e6), minOutput(cotizacion));
      setFirma(sig); await refresh(); await cargar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false); setConfirmando(false);
    }
  }

  async function reclamar() {
    if (!client) return;
    setOcupado(true); setAviso(null);
    try {
      const sig = await client.send.claimWinnings(new PublicKey(pda));
      setFirma(sig); await refresh(); await cargar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
    }
  }

  async function resolver(lado: Side) {
    if (!client) return;
    setOcupado(true); setAviso(null);
    try {
      const sig = await client.send.resolveMarket(new PublicKey(pda), lado);
      setFirma(sig); await refresh(); await cargar();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setAviso(msg.includes("MarketNotExpired") ? "La red devnet todavía no marca el cierre (su reloj va unos segundos atrasado). Intenta de nuevo en 30 segundos." : msg);
    } finally {
      setOcupado(false);
    }
  }

  const nombreCadena = market ? decodeName(market.name) : "";
  const partes = separarNombre(nombreCadena);
  const persona = PERSONAJES[seed?.personaje ?? "adivina"];
  const pregunta = seed?.pregunta ?? partes?.pregunta ?? (nombreCadena || "Mercado");
  const paisVolver = seed?.pais ?? partes?.code;
  const codigoPais = paisVolver && esCodigo(paisVolver) ? paisVolver : null;
  const esCreador = !!publicKey && !!market && market.authority.equals(publicKey);
  const puedeResolver = esCreador && !!estado && estado.expired && !estado.resolved;
  const esperaResolucion = !!estado && estado.expired && !estado.resolved && !esCreador;
  const puedeOperar = status === "ready" && !!balances && balances.sol > 0.001 && !!cotizacion && !ocupado;
  const siPct = estado ? Math.min(100, Math.max(0, Math.round(estado.price * 100))) : 50;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6">
      <div className="mb-5 grid gap-3">
        <div>
          <Link href={codigoPais ? `/pais/${codigoPais}` : "/"} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-deep transition hover:bg-white focus-visible:outline-3 focus-visible:outline-sky">
            <span>←</span>
            {codigoPais ? <Bandera code={codigoPais} className="h-4 w-6" /> : null}
            <span>{codigoPais ? "País" : "Mapa"}</span>
          </Link>
        </div>
        <BarraBilletera publicKey={publicKey} balances={balances} status={status} error={walletError} tipo={tipo} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="grid gap-5 lg:col-span-7">
          <section className="tarjeta anim-entrar p-6">
            <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-3xl">{pregunta}</h1>
            {estado ? (
              <>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="etiqueta rounded-full bg-ice px-3 py-1 text-deep">{estado.resolved ? "Resuelto" : estado.expired ? "Cerrado" : "Abierto"}</span>
                  <span className="font-mono text-xs text-muted">{estado.secondsLeft >= 172800 ? `Cierra en ${Math.floor(estado.secondsLeft / 86400)} días` : estado.secondsLeft > 0 ? `Cierra en ${Math.floor(estado.secondsLeft / 3600)}h ${Math.floor((estado.secondsLeft % 3600) / 60)}m` : "Vencido"}</span>
                </div>
                <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="etiqueta text-up">Probabilidad de SÍ</p>
                    <p className="mt-1 font-mono text-5xl font-medium text-up sm:text-6xl">{siPct}%</p>
                  </div>
                  <div className="text-right">
                    <p className="etiqueta text-down">NO</p>
                    <p className="mt-1 font-mono text-3xl font-medium text-down sm:text-4xl">{100 - siPct}%</p>
                  </div>
                </div>
                <div className="barra mt-4 h-3"><span style={{ width: `${Math.min(100, Math.max(0, estado.price * 100))}%` }} /></div>
              </>
            ) : (
              <p className="mt-4 text-sm text-muted">Leyendo el mercado en devnet…</p>
            )}
          </section>

          <section className="tarjeta anim-entrar p-5" style={{ animationDelay: "60ms" }}>
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink font-display text-xs text-sun">8</span>
              <p className="etiqueta text-deep">{persona.nombre}</p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink">{persona.frase(pregunta)}</p>
            <p className="mt-2 text-xs text-muted">Humor, no consejo. Nadie adivina de verdad.</p>
          </section>

          {meta ? (
            <section className="tarjeta anim-entrar grid gap-3 p-6" style={{ animationDelay: "120ms" }}>
              <h2 className="font-display text-base tracking-tight text-ink">Reglas de esta adivinanza{meta.nicho ? ` · ${meta.nicho}` : ""}</h2>
              <ReglasNicho criteria={meta.criteria} voidCondition={meta.voidCondition} fuentes={meta.fuentes} />
            </section>
          ) : null}

          <p className="px-1 text-xs leading-relaxed text-muted">
            Hecho sobre pm-AMM en Solana (devnet). La resolución es manual: la hace quien crea el mercado, con registro visible. Sin oráculo mágico. No es consejo financiero.
          </p>
        </div>

        <aside className="tarjeta anim-entrar p-6 lg:sticky lg:top-20 lg:col-span-5" style={{ animationDelay: "90ms" }}>
          {puedeResolver ? (
            <>
              <h2 className="font-display text-lg tracking-tight text-ink">Resolver (solo el creador)</h2>
              <p className="mt-1 text-sm text-muted">El mercado cerró. Revisa la fuente y marca el resultado real. Queda registrado en la cadena.</p>
              <div className="mt-4 flex gap-2.5">
                {(["yes", "no"] as const).map((lado) => (
                  <button key={lado} onClick={() => resolver(lado)} disabled={ocupado} aria-label={`Resolver: ganó ${lado === "yes" ? "SÍ" : "NO"}`} className={`btn min-h-11 flex-1 ${lado === "yes" ? "btn-si" : "btn-no"}`}>
                    {ocupado ? "Firmando…" : lado === "yes" ? "Ganó SÍ" : "Ganó NO"}
                  </button>
                ))}
              </div>
            </>
          ) : esperaResolucion ? (
            <p className="text-sm font-medium text-muted">Cerrado. Esperando que el creador lo resuelva.</p>
          ) : estado?.resolved ? (
            <>
              <h2 className="font-display text-lg tracking-tight text-ink">Mercado resuelto</h2>
              <p className="mt-1 text-sm text-muted">Ganó <b className="text-ink">{estado.winner === "yes" ? "SÍ" : "NO"}</b>. Si tienes tokens ganadores, recógelos.</p>
              <button onClick={reclamar} disabled={ocupado} className="btn btn-sol mt-4 min-h-11 w-full">{ocupado ? "Reclamando…" : "Reclamar ganancias"}</button>
            </>
          ) : (
            <>
              <h2 className="font-display text-lg tracking-tight text-ink">Adivina SÍ</h2>
              <label className="mt-3 block text-sm font-bold text-ink" htmlFor="cantidad">Cuánto pones (USDC de prueba)</label>
              <input id="cantidad" type="number" min={1} max={balances?.usdc ?? 1000} step={1} value={cantidad} onChange={(e) => { setCantidad(Number(e.target.value)); setConfirmando(false); }} className="campo mt-1.5 min-h-11 font-mono text-lg font-medium" />
              <div className="mt-2.5 flex gap-2" role="group" aria-label="Sumar monto rápido">
                {[1, 5, 10].map((inc) => (
                  <button key={inc} type="button" onClick={() => { setCantidad((prev) => Math.min(Math.max(1, Math.floor(balances?.usdc ?? 1000)), Math.max(0, prev) + inc)); setConfirmando(false); }} className="btn btn-blanco min-h-11 flex-1 px-3 py-2 font-mono text-xs">+{inc}</button>
                ))}
              </div>
              {cotizacion ? (
                <dl className="mt-4 grid grid-cols-2 gap-y-2 rounded-2xl bg-ice p-4 text-sm">
                  <dt className="text-muted">Recibes (aprox.)</dt>
                  <dd className="text-right font-mono font-medium text-up">{(cotizacion.out / 1_000_000).toFixed(4)} SÍ</dd>
                  <dt className="text-muted">Comisión incluida</dt>
                  <dd className="text-right font-mono text-ink">{(cotizacion.fee / 1_000_000).toFixed(4)} USDC</dd>
                  <dt className="text-muted">Precio promedio</dt>
                  <dd className="text-right font-mono text-ink">{cotizacion.out > 0 ? ((cantidad * 1_000_000) / cotizacion.out * 100).toFixed(1) : "—"}¢</dd>
                </dl>
              ) : (
                <p className="mt-4 text-sm text-muted">No hay cotización para esa cantidad.</p>
              )}
              {confirmando ? (
                <div className="mt-4 flex gap-2.5">
                  <button onClick={operar} disabled={!puedeOperar} className="btn btn-si min-h-11 flex-1">{ocupado ? "Firmando…" : "Confirmar: adivino SÍ"}</button>
                  <button onClick={() => setConfirmando(false)} className="btn btn-blanco min-h-11">Cancelar</button>
                </div>
              ) : (
                <button onClick={() => setConfirmando(true)} disabled={!puedeOperar} className="btn btn-si mt-4 min-h-11 w-full">{status !== "ready" ? "Preparando billetera…" : `Adivinar SÍ ${siPct}¢`}</button>
              )}
              {status === "ready" && balances && balances.sol <= 0.001 ? (
                <p className="mt-2 text-xs font-medium text-down">Tu billetera de prueba aún no tiene SOL para la comisión de red.</p>
              ) : null}
            </>
          )}
          {aviso ? <p className="mt-4 rounded-xl bg-down-soft px-4 py-3 break-words text-sm font-semibold text-down">{aviso}</p> : null}
          {firma ? (
            <p className="mt-4 rounded-xl bg-up-soft px-4 py-3 text-sm font-semibold text-up">
              <span>Listo. </span>
              <a className="block max-w-full truncate font-mono text-xs underline" href={`${EXPLORER}/tx/${firma}${DEVNET_QUERY}`} target="_blank" rel="noreferrer">Ver la transacción · {firma}</a>
            </p>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
