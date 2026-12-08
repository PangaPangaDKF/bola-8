"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ensureFunded, getBalances } from "@/lib/burner";
import { DEVNET_QUERY, EXPLORER } from "@/lib/config";
import { useDemoWallet } from "@/lib/useDemoWallet";
import {
  MAX_NOMBRE_BYTES,
  METODO_RESOLUCION,
  NICHOS,
  bytesUtf8,
  guardarMeta,
  nombreOnChain,
  type CodigoPais,
  type Fuente,
  type PrediccionGente,
} from "@/data/nichos";

const DURACIONES = [
  { secs: 900, label: "15 min" },
  { secs: 86_400, label: "1 día" },
  { secs: 604_800, label: "7 días" },
];
const SOL_MINIMO = 0.03; // createMarket costs ~0.028 SOL of rent (PROVEN 2026-12-08)
const ahoraSecs = () => Math.floor(Date.now() / 1000);
const campo =
  "mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-100 outline-none focus:border-amber-400";

type Props = { code: CodigoPais; nombrePais: string; onCreado: (p: PrediccionGente) => void };

export function CrearPrediccion({ code, nombrePais, onCreado }: Props) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="w-full rounded-3xl border border-dashed border-amber-400/50 bg-amber-400/5 px-5 py-4 text-left font-bold text-amber-300 transition hover:bg-amber-400/10"
      >
        + Crear predicción para {nombrePais}
      </button>
    );
  }
  return <PanelCrear key={code} code={code} nombrePais={nombrePais} onCreado={onCreado} onCerrar={() => setAbierto(false)} />;
}

export function ReglasNicho({ criteria, voidCondition, fuentes }: { criteria: string; voidCondition: string; fuentes: Fuente[] }) {
  return (
    <dl className="grid gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm">
      <dt className="font-bold text-slate-200">Cómo se resuelve</dt>
      <dd className="text-slate-300">{criteria}</dd>
      <dt className="font-bold text-slate-200">Si no hay dato</dt>
      <dd className="text-slate-300">{voidCondition}</dd>
      <dt className="font-bold text-slate-200">Fuentes</dt>
      <dd className="flex flex-wrap gap-x-3 gap-y-1">
        {fuentes.map((f) => (
          <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="text-amber-300 underline">
            {f.name}
          </a>
        ))}
      </dd>
      <dd className="text-xs text-slate-500">{METODO_RESOLUCION}</dd>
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

type PanelProps = Props & { onCerrar: () => void };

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
  const primerCampo = useRef<HTMLSelectElement>(null);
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
      className="grid gap-4 rounded-3xl border border-amber-400/40 bg-slate-950/90 p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black">Nueva predicción · {nombrePais}</h2>
        <button type="button" onClick={onCerrar} disabled={enviando} aria-label="Cerrar" className="rounded-lg px-2 text-slate-400 hover:text-amber-300 disabled:opacity-40">
          ✕
        </button>
      </div>

      <label className="text-sm text-slate-400">
        Tema
        <select ref={primerCampo} value={nichoId} onChange={(e) => setNichoId(e.target.value)} className={campo}>
          {nichos.map((n) => (
            <option key={n.id} value={n.id}>
              {n.icon} {n.label}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap gap-2" aria-label="Ejemplos">
        {nicho.ejemplos.map((ej) => (
          <button key={ej} type="button" onClick={() => setPregunta(ej)} className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-amber-400 hover:text-amber-200">
            {ej}
          </button>
        ))}
      </div>

      <label className="text-sm text-slate-400">
        Pregunta (de sí o no)
        <input value={pregunta} onChange={(e) => setPregunta(e.target.value)} placeholder="¿Pasará algo antes del cierre?" className={campo} />
        <span aria-live="polite" className={`mt-1 block text-xs ${excede ? "font-bold text-red-300" : "text-slate-500"}`}>
          {bytes}/{MAX_NOMBRE_BYTES} bytes en la cadena (incluye “[{code}] ”; ¿, tildes y ñ cuentan doble)
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm text-slate-400">
          Duración
          <select value={duracion} onChange={(e) => setDuracion(Number(e.target.value))} className={campo}>
            {DURACIONES.map((d) => (
              <option key={d.secs} value={d.secs}>{d.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-400">
          Probabilidad inicial de SÍ: <b className="text-amber-300">{probPct}%</b>
          <input type="range" min={5} max={95} step={5} value={probPct} onChange={(e) => setProbPct(Number(e.target.value))} className="mt-3 w-full accent-amber-400" />
        </label>
        <label className="text-sm text-slate-400">
          Liquidez (mUSDC, 10–100)
          <input type="number" min={10} max={100} step={1} value={liquidez} onChange={(e) => setLiquidez(Number(e.target.value))} className={campo} />
        </label>
      </div>

      <ReglasNicho criteria={nicho.defaultCriteria} voidCondition={nicho.voidCondition} fuentes={nicho.fuentes} />

      <button type="submit" disabled={!puedeEnviar} className="rounded-xl bg-amber-400 px-4 py-3 font-black text-slate-950 transition hover:bg-amber-300 disabled:opacity-40">
        {enviando ? "Creando en devnet…" : !listo ? "Preparando billetera…" : "Crear predicción"}
      </button>

      {error ? <p role="alert" className="break-words text-sm text-red-300">{error}</p> : null}
      {hecho ? (
        <p className="text-sm text-lime-300">
          ¡Creada!{" "}
          <a className="underline" href={`${EXPLORER}/tx/${hecho.sig}${DEVNET_QUERY}`} target="_blank" rel="noreferrer">
            Ver la transacción
          </a>{" "}
          ·{" "}
          <Link className="underline" href={`/mercado/${hecho.pda}`}>
            Ir al mercado
          </Link>
        </p>
      ) : null}
    </form>
  );
}
