"use client";

import { useMemo } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { PAISES } from "@/lib/mercados";

const W = 900;
const H = 460;

type Props = {
  onPais: (code: string) => void;
  seleccionado?: string | null;
};

export function MapaMundo({ onPais, seleccionado }: Props) {
  const { feats, path } = useMemo(() => {
    const topo = world as unknown as {
      objects: { countries: unknown };
      type: "Topology";
    };
    const fc = feature(topo as never, topo.objects.countries as never) as unknown as {
      features: { id?: string | number; type: string }[];
    };
    const collection = { type: "FeatureCollection", features: fc.features } as never;
    const projection = geoNaturalEarth1().fitSize([W, H], collection);
    return { feats: fc.features, path: geoPath(projection) };
  }, []);

  const porNum = new Map(PAISES.map((p) => [p.isoNum, p]));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Mapa del mundo con países donde hay mercados"
    >
      {feats.map((f, i) => {
        const num = String(Number(f.id));
        const pais = porNum.get(num);
        const activo = pais && seleccionado === pais.code;
        return (
          <path
            key={i}
            d={path(f as never) ?? undefined}
            fill={activo ? "#22c55e" : pais ? "#f59e0b" : "#1e293b"}
            stroke="#070b14"
            strokeWidth={0.6}
            style={{ cursor: pais ? "pointer" : "default", transition: "fill .2s" }}
            onClick={pais ? () => onPais(pais.code) : undefined}
          >
            <title>{pais ? `${pais.nombre} · toca para ver sus mercados` : ""}</title>
          </path>
        );
      })}
    </svg>
  );
}
