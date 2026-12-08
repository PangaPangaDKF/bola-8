import seedsJson from "@/data/seeds.json";
import type { Personaje } from "./personajes";

export type Pais = {
  code: string;
  nombre: string;
  bandera: string;
  moneda: string;
  fiat?: string;
  isoNum: string;
};

export const PAISES: Pais[] = [
  { code: "VE", nombre: "Venezuela", bandera: "🇻🇪", moneda: "USD / BCV", isoNum: "862" },
  { code: "CO", nombre: "Colombia", bandera: "🇨🇴", moneda: "COP", fiat: "cop", isoNum: "170" },
  { code: "AR", nombre: "Argentina", bandera: "🇦🇷", moneda: "ARS", fiat: "ars", isoNum: "32" },
];

export type MercadoSeed = {
  id: string;
  pais: string;
  pregunta: string;
  personaje: Personaje;
  dias: number;
  precioInicialBps: number;
  liquidezUsdc: number;
};

export const MERCADOS_SEED: MercadoSeed[] = seedsJson as MercadoSeed[];

export type RegistroMercado = {
  pda: string;
  signature: string;
  endTs: number;
  creado: string;
};

export type Registro = Record<string, RegistroMercado>;

export function seedPorId(id: string): MercadoSeed | undefined {
  return MERCADOS_SEED.find((m) => m.id === id);
}

export function seedPorPda(pda: string, registro: Registro): MercadoSeed | undefined {
  const entry = Object.entries(registro).find(([, v]) => v.pda === pda);
  return entry ? seedPorId(entry[0]) : undefined;
}
