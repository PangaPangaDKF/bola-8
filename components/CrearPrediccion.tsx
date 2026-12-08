"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ensureFunded, getBalances } from "@/lib/burner";
import { DEVNET_QUERY, EXPLORER } from "@/lib/config";
import { useDemoWallet } from "@/lib/useDemoWallet";
import { MAX_NOMBRE_BYTES, METODO_RESOLUCION, NICHOS, bytesUtf8, guardarMeta, nombreOnChain, type CodigoPais, type Fuente, type PrediccionGente } from "@/data/nichos";

const DURACIONES = [{ secs: 900, label: "15 min" }, { secs: 86_400, label: "1 día" }, { secs: 604_800, label: "7 días" }];
const SOL_MINIMO = 0.03; // createMarket costs ~0.028 SOL of rent (PROVEN 2026-12-08)
const ahoraSecs = () => Math.floor(Date.now() / 1000);

type Props = { code: CodigoPais; nombrePais: string; onCreado: (p: PrediccionGente) => void; abierto?: boolean; onCambiarAbierto?: (abierto: boolean) => void };

export function CrearPrediccion({ code, nombrePais, onCreado, abierto, onCambiarAbierto }: Props) {
  const [interno, setInterno] = useState(false);
  const esControlado = abierto !== undefined;
  const visible = esControlado ? abierto : interno;
  const cambiar = (v: boolean) => (onCambiarAbierto ? onCambiarAbierto(v) : setInterno(v));
  if (!visible) {
    if (esControlado) return null;
    return <button type="button" onClick={() => cambiar(true)} className="btn btn-sol min-h-11">+ Crear predicción para {nombrePais}</button>;
  }
  return <PanelCrear key={code} code={code} nombrePais={nombrePais} onCreado={onCreado} onCerrar={() => cambiar(false)} />;
}

export function ReglasNicho({ criteria, voidCondition, fuentes }: { criteria: string; voidCondition: string; fuentes: Fuente[] }) {
  return (
    <dl className="grid gap-2 rounded-2xl bg-ice p-4 text-sm">
      <dt className="etiqueta text-deep">Cómo se resuelve</dt>
      <dd className="text-ink">{criteria}</dd>
      <dt className="mt-1 etiqueta text-deep">Si no hay dato</dt>
      <dd className="text-ink">{voidCondition}</dd>
      <dt className="mt-1 etiqueta text-deep">Fuentes</dt>
      <dd className="flex flex-wrap gap-2">
        {fuentes.map((f) => (
          <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-deep underline decoration-sky decoration-2 underline-offset-2 transition hover:bg-sky/20">
            {f.name}
          </a>
        ))}
      </dd>
      <dd className="mt-1 text-xs text-muted">{METODO_RESOLUCION}</dd>
    </dl>
  );
}

function traducirError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const m = msg.toLowerCase();
  if (m.includes("insufficient") || m.includes("0x1")) return "Saldo insuficiente de SOL o mUSDC de prueba.";
  if (m.includes("blockhash") || m.includes("timeout") || m.includes("fetch") || m.includes("429"))
    return "La red devnet no respondió a tiempo. Intenta de nuevo en unos segundos.";
  return `No se pudo crear la predicción: ${msg}`;
}

type PanelProps = { code: CodigoPais; nombrePais: string; onCreado: (p: PrediccionGente) => void; onCerrar: () => void };

function PanelCrear({ code, nombrePais, onCreado, onCerrar }: PanelProps) {
  const nichos = NICHOS[code];
  const { client, publicKey, connection, status, refresh } = useDemoWallet();
  const [nichoId, setNichoId] = useState(nichos[0].id);
  const [pregunta, setPregunta] = useState("");
  const [duracion, setDuracion] = useState(86_400);
  const [probPct, setProbPct] = useState(50);
  const [liquidez, setLiquidez] = useState(20);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<{ sig: string; pda: string } | null>(null);
  const primerCampo = useRef<HTMLButtonElement>(null);
  const enviandoRef = useRef(false);

  const nicho = nichos.find((n) => n.id === nichoId) ?? nichos[0];
  const nombre = nombreOnChain(code, pregunta);
  const bytes = bytesUtf8(nombre);
  const excede = bytes > MAX_NOMBRE_BYTES;
  const liquidezOk = Number.isFinite(liquidez) && liquidez >= 10 && liquidez <= 100;
  const listo = !!client && !!publicKey && status !== "loading" && status !== "funding";
  const puedeEnviar = listo && !enviando && pregunta.trim().length > 0 && !excede && liquidezOk;

  useEffect(() => primerCampo.current?.focus(), []);
  useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && !enviandoRef.current) onCerrar();
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [onCerrar]);

  async function crear(ev: FormEvent) {
    ev.preventDefault();
    if (!puedeEnviar || !client || !publicKey || enviandoRef.current) return;
    enviandoRef.current = true;
    setEnviando(true);
    setError(null);
    setHecho(null);
    try {
      let { balances } = await ensureFunded(connection, publicKey);
      if (balances.sol < SOL_MINIMO || balances.usdc < liquidez) {
        await fetch("/api/sponsor", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ wallet: publicKey.toBase58() }),
        }).catch(() => null);
        balances = await getBalances(connection, publicKey);
      }
      if (balances.sol < SOL_MINIMO) throw new Error("insufficient SOL");
      if (balances.usdc < liquidez) {
        setError(`Necesitas ${liquidez} mUSDC de prueba y tienes ${balances.usdc.toFixed(2)}. Baja la liquidez o espera la recarga.`);
        return;
      }
      const durationSecs = Math.max(300, duracion);
      const r = await client.send.createMarket({
        name: nombre,
        durationSecs,
        initialPriceBps: Math.round(probPct * 100),
        depositUsdc: liquidez,
      });
      const pda = String(r.marketPda);
      guardarMeta(pda, {
        nicho: nicho.label,
        criteria: nicho.defaultCriteria,
        voidCondition: nicho.voidCondition,
        fuentes: nicho.fuentes,
      });
      onCreado({
        pda,
        pregunta: pregunta.trim(),
        endTs: ahoraSecs() + durationSecs,
        precio: probPct / 100,
        resuelto: false,
        autoridad: publicKey.toBase58(),
      });
      setHecho({ sig: r.signature, pda });
      setPregunta("");
      await refresh();
    } catch (e) {
      setError(traducirError(e));
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={crear}
      aria-label={`Crear predicción para ${nombrePais}`}
      className="tarjeta anim-entrar grid gap-5 p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg tracking-tight text-ink">Nueva predicción · {nombrePais}</h2>
        <button type="button" onClick={onCerrar} disabled={enviando} aria-label="Cerrar" className="btn btn-blanco min-h-11 min-w-11 px-0 py-0 text-base">
          ✕
        </button>
      </div>

      <div className="grid gap-2" role="group" aria-labelledby="tema-label">
        <span id="tema-label" className="text-sm font-bold text-ink">Tema</span>
        <div className="flex flex-wrap gap-2">
          {nichos.map((n, idx) => (
            <button
              key={n.id}
              ref={idx === 0 ? primerCampo : undefined}
              type="button"
              aria-pressed={n.id === nicho.id}
              onClick={() => setNichoId(n.id)}
              className={n.id === nicho.id ? "btn min-h-11 bg-ink px-4 py-2 text-sm text-white shadow-[0_3px_0_var(--color-noche)]" : "btn btn-blanco min-h-11 px-4 py-2 text-sm"}
            >
              {n.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Ejemplos">
        {nicho.ejemplos.map((ej) => (
          <button key={ej} type="button" onClick={() => setPregunta(ej)} className="min-h-11 cursor-pointer rounded-full bg-ice px-3.5 py-2 text-left text-xs font-bold text-deep shadow-[inset_0_0_0_1.5px_var(--color-line)] transition hover:bg-sky/20">
            {ej}
          </button>
        ))}
      </div>

      <label className="grid gap-1.5 text-sm font-bold text-ink">
        <span>Pregunta (de sí o no)</span>
        <input value={pregunta} onChange={(e) => setPregunta(e.target.value)} placeholder="¿Pasará algo antes del cierre?" className="campo min-h-11 font-normal" />
        <span aria-live="polite" className={`font-mono text-xs ${excede ? "font-bold text-down" : "font-normal text-muted"}`}>
          {bytes}/{MAX_NOMBRE_BYTES} bytes en la cadena (incluye “[{code}] ”; ¿, tildes y ñ cuentan doble)
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1.5 text-sm font-bold text-ink">
          <span>Duración</span>
          <select value={duracion} onChange={(e) => setDuracion(Number(e.target.value))} className="campo min-h-11 font-mono font-normal">
            {DURACIONES.map((d) => <option key={d.secs} value={d.secs}>{d.label}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-bold text-ink">
          <span>Probabilidad inicial de SÍ: <b className="font-mono text-deep">{probPct}%</b></span>
          <input type="range" min={5} max={95} step={5} value={probPct} onChange={(e) => setProbPct(Number(e.target.value))} className="min-h-11 w-full cursor-pointer accent-deep" />
        </label>
        <label className="grid gap-1.5 text-sm font-bold text-ink">
          <span>Liquidez (mUSDC, 10–100)</span>
          <input type="number" min={10} max={100} step={1} value={liquidez} onChange={(e) => setLiquidez(Number(e.target.value))} className="campo min-h-11 font-mono font-normal" />
        </label>
      </div>

      <ReglasNicho criteria={nicho.defaultCriteria} voidCondition={nicho.voidCondition} fuentes={nicho.fuentes} />

      <button type="submit" disabled={!puedeEnviar} className="btn btn-sol min-h-11 w-full">
        {enviando ? "Creando en devnet…" : !listo ? "Preparando billetera…" : "Crear predicción"}
      </button>

      {error ? <p role="alert" className="rounded-xl bg-down-soft px-4 py-3 break-words text-sm font-semibold text-down">{error}</p> : null}
      {hecho ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-up-soft px-4 py-3 text-sm font-semibold text-up">
          <span>¡Creada!</span>
          <a className="max-w-full truncate font-mono underline" href={`${EXPLORER}/tx/${hecho.sig}${DEVNET_QUERY}`} target="_blank" rel="noreferrer">Ver la transacción · {hecho.sig}</a>
          <span>·</span>
          <Link className="underline" href={`/mercado/${hecho.pda}`}>Ir al mercado</Link>
        </div>
      ) : null}
    </form>
  );
}
