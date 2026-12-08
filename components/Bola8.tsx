"use client";

import { useId, useRef, useState } from "react";

// The brand object: a magic 8-ball. Ambient float always; tap/Enter shakes it (520 ms, 3 decaying
// oscillations = "error/attention shake" pattern) and reveals an answer in the blue window with an
// overshoot pop (ease-out-back). Motion values from the LottieFiles motion-design skill (Playful).
const RESPUESTAS = [
  "SÍ, SIN\nDUDA",
  "LA CALLE\nDICE\nQUE SÍ",
  "PREGÚNTALE\nA TU PAÍS",
  "MUY\nDUDOSO",
  "LAS SEÑALES\nDICEN SÍ",
  "MEJOR\nCOMPRA NO",
  "VUELVE A\nPREGUNTAR",
  "NI EL DÓLAR\nLO SABE",
];

type Props = { tamano?: number; className?: string; interactiva?: boolean };

export function Bola8({ tamano = 260, className = "", interactiva = true }: Props) {
  const id = useId().replace(/:/g, "");
  const [respuesta, setRespuesta] = useState<string | null>(null);
  const [sacudiendo, setSacudiendo] = useState(false);
  const ultima = useRef(-1);

  function agitar() {
    if (!interactiva || sacudiendo) return;
    setSacudiendo(true);
    setRespuesta(null);
    window.setTimeout(() => {
      let i = Math.floor(Math.random() * RESPUESTAS.length);
      if (i === ultima.current) i = (i + 1) % RESPUESTAS.length;
      ultima.current = i;
      setRespuesta(RESPUESTAS[i]);
      setSacudiendo(false);
    }, 520);
  }

  const bola = (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true" className="block">
      <defs>
        <radialGradient id={`cuerpo-${id}`} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#4a5160" />
          <stop offset="35%" stopColor="#1a1d24" />
          <stop offset="100%" stopColor="#020305" />
        </radialGradient>
        <radialGradient id={`brillo-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`ventana-${id}`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#3a1680" />
          <stop offset="100%" stopColor="#0a0418" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="92" fill={`url(#cuerpo-${id})`} />
      <circle cx="100" cy="100" r="92" fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="2" />
      {respuesta ? (
        <g>
          <circle cx="100" cy="104" r="44" fill={`url(#ventana-${id})`} stroke="#000" strokeWidth="3" />
          <g className="anim-revelar" style={{ transformOrigin: "100px 104px" }}>
            <path d="M100 72 L134 128 L66 128 Z" fill="#9945ff" stroke="#c08bff" strokeWidth="1.5" strokeLinejoin="round" />
            {respuesta.split("\n").map((linea, i, arr) => (
              <text
                key={i}
                x="100"
                y={113 - ((arr.length - 1) * 10) / 2 + i * 10}
                textAnchor="middle"
                fontSize="8.4"
                fontWeight="700"
                fill="#fff"
                style={{ fontFamily: "var(--font-archivo), system-ui, sans-serif", letterSpacing: "0.04em" }}
              >
                {linea}
              </text>
            ))}
          </g>
        </g>
      ) : (
        <g>
          <circle cx="100" cy="96" r="40" fill="#fff" />
          <text x="100" y="117" textAnchor="middle" fontSize="58" fill="#0b0d12" style={{ fontFamily: "var(--font-bungee), system-ui, sans-serif" }}>
            8
          </text>
        </g>
      )}
      <ellipse cx="72" cy="52" rx="38" ry="22" fill={`url(#brillo-${id})`} className="anim-brillo" transform="rotate(-28 72 52)" />
      <circle cx="146" cy="150" r="6" fill="#fff" opacity="0.12" />
    </svg>
  );

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`} style={{ width: `min(${tamano}px, 64vw)` }}>
      <div className="anim-flotar w-full">
        {interactiva ? (
          <button
            type="button"
            onClick={agitar}
            aria-label="Agitar la Bola 8 para recibir una respuesta"
            className={`block w-full rounded-full focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sky ${sacudiendo ? "anim-sacudir" : ""}`}
            style={{ transformOrigin: "50% 80%" }}
          >
            {bola}
          </button>
        ) : (
          bola
        )}
      </div>
      <div
        aria-hidden="true"
        className="mt-2 h-4 rounded-[50%] bg-noche/25 blur-[6px]"
        style={{ width: "55%" }}
      />
      {interactiva && (
        <p aria-live="polite" className="sr-only">
          {respuesta ? `La Bola 8 dice: ${respuesta.replace(/\n/g, " ")}` : ""}
        </p>
      )}
    </div>
  );
}

/** Small static ball for the logo. */
export function Bola8Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="logo-b8" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#4a5160" />
          <stop offset="45%" stopColor="#15181e" />
          <stop offset="100%" stopColor="#000" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="url(#logo-b8)" />
      <circle cx="20" cy="19" r="8.5" fill="#fff" />
      <text x="20" y="23.6" textAnchor="middle" fontSize="12" fill="#000" style={{ fontFamily: "var(--font-bungee), system-ui, sans-serif" }}>
        8
      </text>
      <ellipse cx="13" cy="10" rx="6" ry="3.4" fill="#fff" opacity="0.35" transform="rotate(-30 13 10)" />
    </svg>
  );
}
