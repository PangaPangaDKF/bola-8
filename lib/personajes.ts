export type Personaje = "trader" | "adivina" | "deidad";

export const PERSONAJES: Record<
  Personaje,
  { nombre: string; emoji: string; color: string; frase: (pregunta: string) => string }
> = {
  trader: {
    nombre: "El Trader",
    emoji: "📈",
    color: "text-lime-300",
    frase: (p) =>
      `"${p}"… yo no veo riesgo, veo descuento. Entra con todo. O con nada. No es consejo financiero.`,
  },
  adivina: {
    nombre: "La Adivina",
    emoji: "🔮",
    color: "text-fuchsia-300",
    frase: (p) =>
      `Las cartas dicen que "${p}"… pero salieron boca abajo y una es el reverso de un recibo. Igual cuenta.`,
  },
  deidad: {
    nombre: "La Deidad",
    emoji: "🛐",
    color: "text-amber-300",
    frase: (p) =>
      `Tu petición sobre "${p}" fue recibida. Trámite #47. Respuesta estimada: cuando haya paciencia.`,
  },
};
