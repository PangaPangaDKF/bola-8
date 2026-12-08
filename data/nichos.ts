// Regional niches for "Crear predicción local" (VE, CO, AR only).
// Resolution is honest and manual: there is NO oracle. The creator resolves
// after the end time, citing the source listed in the niche.

export type CodigoPais = "VE" | "CO" | "AR";
export const CODIGOS: readonly CodigoPais[] = ["VE", "CO", "AR"];

export function esCodigo(code: string): code is CodigoPais {
  return (CODIGOS as readonly string[]).includes(code);
}

export type Fuente = { name: string; url: string };

export type Nicho = {
  id: string;
  label: string;
  icon: string;
  defaultCriteria: string;
  voidCondition: string;
  fuentes: Fuente[];
  ejemplos: string[];
};

export const METODO_RESOLUCION =
  "Quien crea la adivinanza la resuelve a mano después de la fecha de cierre, citando la fuente. Sin oráculo.";

export const NICHOS: Record<CodigoPais, Nicho[]> = {
  VE: [
    {
      id: "ve-economia",
      label: "Economía",
      icon: "💵",
      defaultCriteria:
        "SÍ si el dato oficial publicado por el BCV cumple lo que dice la pregunta en la fecha de cierre. Si no, NO.",
      voidCondition:
        "Si el BCV no publica el dato antes del cierre, el creador lo explica y resuelve NO.",
      fuentes: [{ name: "Banco Central de Venezuela (BCV)", url: "https://www.bcv.org.ve" }],
      ejemplos: ["¿El dólar BCV pasa de 60 Bs este mes?", "¿Sube el dólar BCV esta semana?"],
    },
    {
      id: "ve-servicios",
      label: "Servicios (luz y agua)",
      icon: "💡",
      defaultCriteria:
        "SÍ si Corpoelec o la prensa local confirman lo que dice la pregunta antes del cierre. Si no, NO.",
      voidCondition:
        "Si no hay ninguna fuente pública que confirme o niegue el hecho, el creador resuelve NO.",
      fuentes: [{ name: "Corpoelec", url: "https://www.corpoelec.gob.ve" }],
      ejemplos: ["¿Hay apagón en Maracaibo esta semana?", "¿Llega el agua a mi zona el lunes?"],
    },
    {
      id: "ve-beisbol",
      label: "Béisbol LVBP",
      icon: "⚾",
      defaultCriteria:
        "SÍ si el resultado oficial publicado por la LVBP cumple lo que dice la pregunta. Si no, NO.",
      voidCondition:
        "Si el juego se suspende o se pospone después del cierre, el creador resuelve NO.",
      fuentes: [{ name: "Liga Venezolana de Béisbol Profesional", url: "https://www.lvbp.com" }],
      ejemplos: ["¿Leones gana su próximo juego?", "¿Magallanes llega a la final?"],
    },
  ],
  CO: [
    {
      id: "co-economia",
      label: "TRM y Economía",
      icon: "📊",
      defaultCriteria:
        "SÍ si la TRM o el dato oficial (Banco de la República o DANE) cumple lo que dice la pregunta en la fecha de cierre. Si no, NO.",
      voidCondition:
        "Si el dato oficial no se publica antes del cierre, el creador lo explica y resuelve NO.",
      fuentes: [
        { name: "Banco de la República", url: "https://www.banrep.gov.co" },
        { name: "DANE", url: "https://www.dane.gov.co" },
      ],
      ejemplos: ["¿La TRM pasa de 4.200 pesos esta semana?", "¿La inflación del mes baja?"],
    },
    {
      id: "co-betplay",
      label: "Liga BetPlay",
      icon: "⚽",
      defaultCriteria:
        "SÍ si el resultado oficial publicado por la DIMAYOR cumple lo que dice la pregunta. Si no, NO.",
      voidCondition:
        "Si el partido se suspende o se aplaza después del cierre, el creador resuelve NO.",
      fuentes: [{ name: "DIMAYOR", url: "https://dimayor.com.co" }],
      ejemplos: ["¿Nacional gana el próximo clásico?", "¿Millonarios clasifica a cuadrangulares?"],
    },
  ],
  AR: [
    {
      id: "ar-dolar-ipc",
      label: "Dólar e IPC",
      icon: "📈",
      defaultCriteria:
        "SÍ si el dato oficial (INDEC o BCRA) cumple lo que dice la pregunta en la fecha de cierre. Si no, NO.",
      voidCondition:
        "Si el dato oficial no se publica antes del cierre, el creador lo explica y resuelve NO.",
      fuentes: [
        { name: "INDEC", url: "https://www.indec.gob.ar" },
        { name: "BCRA", url: "https://www.bcra.gob.ar" },
      ],
      ejemplos: ["¿El IPC del mes da menos de 3%?", "¿El dólar oficial sube esta semana?"],
    },
    {
      id: "ar-futbol",
      label: "Fútbol (Liga Profesional)",
      icon: "⚽",
      defaultCriteria:
        "SÍ si el resultado oficial publicado por la AFA cumple lo que dice la pregunta. Si no, NO.",
      voidCondition:
        "Si el partido se suspende o se posterga después del cierre, el creador resuelve NO.",
      fuentes: [{ name: "AFA / Liga Profesional", url: "https://www.afa.com.ar" }],
      ejemplos: ["¿Boca le gana a River en el superclásico?", "¿Racing termina primero?"],
    },
  ],
};

// ---- on-chain name: `[XX] pregunta`, 1..64 UTF-8 bytes ----------------------

export const MAX_NOMBRE_BYTES = 64;

export function nombreOnChain(code: CodigoPais, pregunta: string): string {
  return `[${code}] ${pregunta.trim()}`;
}

export function bytesUtf8(texto: string): number {
  return new TextEncoder().encode(texto).length;
}

/** "[VE] ¿Algo?" -> { code: "VE", pregunta: "¿Algo?" }; null if no prefix. */
export function separarNombre(nombre: string): { code: CodigoPais; pregunta: string } | null {
  const m = /^\[(VE|CO|AR)\] ([\s\S]*)$/.exec(nombre);
  return m && esCodigo(m[1]) ? { code: m[1], pregunta: m[2] } : null;
}

// ---- what the API returns for "Predicciones de la gente" -------------------

export type PrediccionGente = {
  pda: string;
  pregunta: string;
  endTs: number;
  precio: number;
  resuelto: boolean;
  autoridad: string;
};

// ---- per-market metadata kept in the creator's browser ---------------------

export type MetaMercado = {
  nicho: string;
  criteria: string;
  voidCondition: string;
  fuentes: Fuente[];
};

export const claveMeta = (pda: string) => `b8-meta:${pda}`;

export function guardarMeta(pda: string, meta: MetaMercado): void {
  try {
    localStorage.setItem(claveMeta(pda), JSON.stringify(meta));
  } catch {
    // storage full or blocked: the market still exists on-chain
  }
}

/** Raw stored JSON (null on the server or if storage is blocked). */
export function leerMetaRaw(pda: string): string | null {
  try {
    return localStorage.getItem(claveMeta(pda));
  } catch {
    return null;
  }
}

/** Validate a stored `b8-meta:*` JSON string (it is user-controlled). */
export function parsearMeta(raw: string | null): MetaMercado | null {
  try {
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    if (typeof o.criteria !== "string" || typeof o.voidCondition !== "string") return null;
    const fuentes = Array.isArray(o.fuentes)
      ? o.fuentes.filter(
          (f): f is Fuente =>
            typeof f === "object" &&
            f !== null &&
            typeof (f as Fuente).name === "string" &&
            typeof (f as Fuente).url === "string" &&
            /^https?:\/\//.test((f as Fuente).url),
        )
      : [];
    return {
      nicho: typeof o.nicho === "string" ? o.nicho : "",
      criteria: o.criteria,
      voidCondition: o.voidCondition,
      fuentes,
    };
  } catch {
    return null;
  }
}
