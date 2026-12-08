"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import type { MarketAccount } from "@pm-amm/sdk";
import { BarraBilletera } from "@/components/BarraBilletera";
import { DEVNET_QUERY, EXPLORER } from "@/lib/config";
import { seedPorPda, type Registro } from "@/lib/mercados";
import { PERSONAJES } from "@/lib/personajes";
import { marketState, minOutput, quoteSwap } from "@/lib/pm-amm-helpers";
import { useDemoWallet } from "@/lib/useDemoWallet";
import registroJson from "@/data/mercados.json";

const registro = registroJson as Registro;

export default function MercadoPage() {
  const { pda } = useParams<{ pda: string }>();
  const seed = useMemo(() => seedPorPda(pda, registro), [pda]);
  const { client, publicKey, balances, status, error: walletError, refresh } = useDemoWallet();
  const [market, setMarket] = useState<MarketAccount | null>(null);
  const [cantidad, setCantidad] = useState(5);
  const [aviso, setAviso] = useState<string | null>(null);
  const [firma, setFirma] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const cargar = useCallback(async () => {
    if (!client) return;
    const m = await client.fetchMarket(new PublicKey(pda));
    setMarket(m);
  }, [client, pda]);

  useEffect(() => {
    cargar().catch((e: unknown) => setAviso(e instanceof Error ? e.message : String(e)));
  }, [cargar]);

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
    setOcupado(true);
    setAviso(null);
    setFirma(null);
    try {
      const sig = await client.send.swap(
        new PublicKey(pda),
        "usdcToYes",
        Math.round(cantidad * 1e6),
        minOutput(cotizacion),
      );
      setFirma(sig);
      await refresh();
      await cargar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
      setConfirmando(false);
    }
  }

  async function reclamar() {
    if (!client) return;
    setOcupado(true);
    setAviso(null);
    try {
      const sig = await client.send.claimWinnings(new PublicKey(pda));
      setFirma(sig);
      await refresh();
      await cargar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
    }
  }

  const persona = seed ? PERSONAJES[seed.personaje] : null;
  const pregunta = seed?.pregunta ?? (typeof market?.name === "string" ? market.name : "Mercado");
  const puedeOperar =
    status === "ready" && !!balances && balances.sol > 0.001 && !!cotizacion && !ocupado;

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100">
      <header className="mx-auto max-w-3xl px-5 pt-10 pb-6">
        <Link
          href={seed ? `/pais/${seed.pais}` : "/"}
          className="text-sm text-slate-400 hover:text-amber-300"
        >
          ← {seed ? "País" : "Mapa"}
        </Link>
        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">{pregunta}</h1>
      </header>

      <section className="mx-auto grid max-w-3xl gap-4 px-5 pb-16">
        <BarraBilletera
          publicKey={publicKey}
          balances={balances}
          status={status}
          error={walletError}
        />

        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
          {estado ? (
            <>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-widest text-slate-400">
                    Probabilidad de SÍ
                  </p>
                  <p className="text-6xl font-black text-amber-300">
                    {(estado.price * 100).toFixed(0)}%
                  </p>
                </div>
                <div className="text-right text-sm text-slate-400">
                  <p>{estado.resolved ? "Resuelto" : estado.expired ? "Cerrado" : "Abierto"}</p>
                  <p>
                    {estado.secondsLeft > 0
                      ? `Cierra en ${Math.floor(estado.secondsLeft / 3600)}h ${Math.floor((estado.secondsLeft % 3600) / 60)}m`
                      : "Vencido"}
                  </p>
                </div>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, estado.price * 100))}%` }}
                />
              </div>
            </>
          ) : (
            <p className="text-slate-400">Leyendo el mercado en devnet…</p>
          )}
        </div>

        {persona ? (
          <div className="rounded-3xl border border-fuchsia-500/20 bg-fuchsia-500/5 p-5">
            <p className={`text-sm font-bold ${persona.color}`}>
              {persona.emoji} {persona.nombre}
            </p>
            <p className="mt-1 text-slate-300">{persona.frase(pregunta)}</p>
            <p className="mt-2 text-xs text-slate-500">Humor, no consejo. Nadie adivina de verdad.</p>
          </div>
        ) : null}

        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
          {estado?.resolved ? (
            <>
              <h2 className="text-lg font-bold">Mercado resuelto</h2>
              <p className="mt-1 text-sm text-slate-400">
                Ganó {estado.winner === "yes" ? "SÍ" : "NO"}. Si tienes tokens ganadores, recógelos.
              </p>
              <button
                onClick={reclamar}
                disabled={ocupado}
                className="mt-4 rounded-xl bg-lime-400 px-4 py-2 font-bold text-slate-950 disabled:opacity-40"
              >
                {ocupado ? "Reclamando…" : "Reclamar ganancias"}
              </button>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold">Comprar SÍ</h2>
              <label className="mt-3 block text-sm text-slate-400" htmlFor="cantidad">
                Cuánto pones (mUSDC)
              </label>
              <input
                id="cantidad"
                type="number"
                min={1}
                max={balances?.usdc ?? 1000}
                step={1}
                value={cantidad}
                onChange={(e) => {
                  setCantidad(Number(e.target.value));
                  setConfirmando(false);
                }}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-lg font-bold text-slate-100 outline-none focus:border-amber-400"
              />

              {cotizacion ? (
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-slate-400">Recibes (aprox.)</dt>
                  <dd className="text-right font-bold text-lime-300">
                    {(cotizacion.out / 1_000_000).toFixed(4)} SÍ
                  </dd>
                  <dt className="text-slate-400">Comisión incluida</dt>
                  <dd className="text-right text-slate-300">
                    {(cotizacion.fee / 1_000_000).toFixed(4)} mUSDC
                  </dd>
                  <dt className="text-slate-400">Precio promedio</dt>
                  <dd className="text-right text-slate-300">
                    {(cotizacion.avgPrice * 100).toFixed(1)}%
                  </dd>
                </dl>
              ) : (
                <p className="mt-4 text-sm text-slate-400">No hay cotización para esa cantidad.</p>
              )}

              {confirmando ? (
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={operar}
                    disabled={!puedeOperar}
                    className="flex-1 rounded-xl bg-amber-400 px-4 py-3 font-black text-slate-950 disabled:opacity-40"
                  >
                    {ocupado ? "Firmando…" : "Confirmar compra"}
                  </button>
                  <button
                    onClick={() => setConfirmando(false)}
                    className="rounded-xl border border-slate-700 px-4 py-3 text-slate-300"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmando(true)}
                  disabled={!puedeOperar}
                  className="mt-4 w-full rounded-xl bg-amber-400 px-4 py-3 font-black text-slate-950 disabled:opacity-40"
                >
                  {status !== "ready" ? "Preparando billetera…" : "Ver operación"}
                </button>
              )}
              {status === "ready" && balances && balances.sol <= 0.001 ? (
                <p className="mt-2 text-xs text-amber-300">
                  Tu billetera de prueba aún no tiene SOL para la comisión de red.
                </p>
              ) : null}
            </>
          )}

          {aviso ? <p className="mt-4 break-words text-sm text-red-300">{aviso}</p> : null}
          {firma ? (
            <p className="mt-4 text-sm text-lime-300">
              Listo.{" "}
              <a
                className="underline"
                href={`${EXPLORER}/tx/${firma}${DEVNET_QUERY}`}
                target="_blank"
                rel="noreferrer"
              >
                Ver la transacción
              </a>
            </p>
          ) : null}
        </div>

        <p className="text-xs leading-relaxed text-slate-500">
          Hecho sobre pm-AMM en Solana (devnet). La resolución es manual: la hace quien crea el
          mercado, con registro visible. Sin oráculo mágico. No es consejo financiero.
        </p>
      </section>
    </main>
  );
}
