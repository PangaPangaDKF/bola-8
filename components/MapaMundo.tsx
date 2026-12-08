"use client";

import { memo, useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { PAISES } from "@/lib/mercados";

// Portrait board framed on South America so the three live countries read large.
const W = 560;
const H = 640;
// ISO 3166 numeric ids of South America (the frame), from world-atlas.
const SUDAMERICA = new Set(["32", "68", "76", "152", "170", "218", "328", "600", "604", "740", "858", "862"]);

type Props = {
  onPais: (code: string) => void;
  seleccionado?: string | null;
  /** Open markets per country code, shown in the pin label. */
  conteo?: Record<string, number>;
};

type Feat = { id?: string | number; type: string };

function MapaMundoBase({ onPais, seleccionado, conteo = {} }: Props) {
  const [encima, setEncima] = useState<string | null>(null);

  const { feats, path, centro } = useMemo(() => {
    const topo = world as unknown as { objects: { countries: unknown }; type: "Topology" };
    const fc = feature(topo as never, topo.objects.countries as never) as unknown as { features: Feat[] };
    const marco = { type: "FeatureCollection", features: fc.features.filter((f) => SUDAMERICA.has(String(Number(f.id)))) } as never;
    const projection = geoMercator().fitExtent(
      [
        [24, 24],
        [W - 24, H - 24],
      ],
      marco,
    );
    const p = geoPath(projection);
    const c = new Map<string, [number, number]>();
    for (const f of fc.features) {
      const num = String(Number(f.id));
      const pais = PAISES.find((x) => x.isoNum === num);
      if (pais) c.set(pais.code, p.centroid(f as never) as [number, number]);
    }
    return { feats: fc.features, path: p, centro: c };
  }, []);

  const porNum = useMemo(() => new Map(PAISES.map((p) => [p.isoNum, p])), []);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group" aria-label="Mapa de Sudamérica: toca Venezuela, Colombia o Argentina">
      <defs>
        <pattern id="puntos" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#6db6eb" opacity="0.18" />
        </pattern>
        <filter id="sombra-pais" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="0" floodColor="#c28400" floodOpacity="1" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#puntos)" />
      {feats.map((f, i) => {
        const num = String(Number(f.id));
        const pais = porNum.get(num);
        const d = path(f as never);
        if (!d) return null;
        if (!pais) {
          return <path key={i} d={d} fill="#1c3a63" stroke="#0b2545" strokeWidth={0.8} aria-hidden="true" />;
        }
        const activo = seleccionado === pais.code || encima === pais.code;
        return (
          <path
            key={i}
            d={d}
            role="link"
            tabIndex={0}
            aria-label={`${pais.nombre}: ver y crear predicciones`}
            fill={activo ? "#ffd15e" : "#ffc83d"}
            stroke="#0b2545"
            strokeWidth={1.2}
            filter="url(#sombra-pais)"
            style={{
              cursor: "pointer",
              transition: "fill 150ms ease, transform 200ms cubic-bezier(0.34,1.56,0.64,1)",
              transformBox: "fill-box",
              transformOrigin: "center",
              transform: activo ? "translateY(-3px)" : "none",
              outline: "none",
            }}
            onMouseEnter={() => setEncima(pais.code)}
            onMouseLeave={() => setEncima(null)}
            onFocus={() => setEncima(pais.code)}
            onBlur={() => setEncima(null)}
            onClick={() => onPais(pais.code)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPais(pais.code);
              }
            }}
          />
        );
      })}
      {PAISES.map((p) => {
        const c = centro.get(p.code);
        if (!c) return null;
        // Pin on the country; label nudged so VE and CO (neighbours) never overlap.
        const [x, y] = p.code === "AR" ? [c[0] + 6, c[1] - 40] : c;
        const [dx, dy] = ({ VE: [62, 18], CO: [-58, 10], AR: [0, 0] } as Record<string, [number, number]>)[p.code] ?? [0, 0];
        const n = conteo[p.code];
        const texto = n ? `${p.nombre} · ${n}` : p.nombre;
        const ancho = texto.length * 8.6 + 22;
        const activo = encima === p.code;
        return (
          <g key={p.code} pointerEvents="none" aria-hidden="true">
            <circle cx={x} cy={y} r="7" fill="#ffc83d" className="anim-pulso" />
            <circle cx={x} cy={y} r="6" fill="#0b2545" stroke="#fff" strokeWidth="2.5" />
            <g
              style={{
                transform: activo ? "translateY(-4px) scale(1.05)" : "none",
                transformBox: "fill-box",
                transformOrigin: "center",
                transition: "transform 200ms cubic-bezier(0.34,1.56,0.64,1)",
              }}
            >
              <rect x={x + dx - ancho / 2} y={y + dy - 44} width={ancho} height="26" rx="13" fill="#fff" stroke="#0b2545" strokeWidth="1.5" />
              <text x={x + dx} y={y + dy - 26.5} textAnchor="middle" fontSize="12" fill="#0b2545" style={{ fontFamily: "var(--font-bungee), system-ui, sans-serif" }}>
                {texto}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// The map never re-renders on unrelated state changes (guide 01/02: keep the map isolated).
export const MapaMundo = memo(MapaMundoBase);
