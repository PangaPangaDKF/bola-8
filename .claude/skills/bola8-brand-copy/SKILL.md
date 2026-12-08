---
name: bola8-brand-copy
description: Bola 8 brand, the strict "adivinar" wording and the VE/CO/AR scope for every user-facing text (JSX, metadata, aria-labels, placeholders, errors). Use when writing or editing any visible copy in Bola 8. Do NOT use for colours or layout (anti-ai-slop-ui) or the map (latam-map-engine).
---

# Bola 8 — copy rules

- Product name: **Bola 8**. Countries: only **Venezuela**, **Colombia**, **Argentina** are selectable. The `GLOBAL`
  seed markets exist on-chain for the demo strip only; never offer them as a country.
- Voice: short, direct Latin-American Spanish (neutral "tú"), street humour allowed ("ni el dólar lo sabe"),
  no hype, no "descubre el futuro de…", no emojis in headings, buttons or badges.

## Wording (strict)
- Banned in visible text: `predecir`, `predicción`, `predicciones`, `predict`, `prediction`.
- Use: `adivinar`, `adivina`, `adivinanza`, `adivinanzas`.
- Approved strings: title `Bola 8 — Adivina qué pasa en Venezuela, Colombia y Argentina`; hero
  `Elige el mercado. Adivina. Cobra.`; buy `Adivinar SÍ 64¢`; create `+ Crear adivinanza en Venezuela`;
  list `Adivinanzas de la gente`; country page lead `¿Qué vas a adivinar hoy?`.
- Internal names (`PrediccionGente`, `CrearPrediccion.tsx`) stay: renaming them breaks imports for no user value.

## Test markets
Venezuela is the meme country: demo questions there are about power cuts and Christmas
(`¿Se cocinan las hallacas sin que se vaya la luz?`). Questions are ≤64 UTF-8 bytes with the `[VE] ` prefix
(pm-AMM name limit), each with a written resolution source.

## Check before finishing
`grep -rniE "predec|predic" app components` may only hit code identifiers and comments, never JSX text.
