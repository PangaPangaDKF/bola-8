---
name: anti-ai-slop-ui
description: Bola 8 visual system (Solana purple and green over a near-black violet ink, predictfully-style chunky type and pill buttons) and the list of generic AI-slop patterns to remove. Use when creating or editing any Bola 8 component or style. Do NOT use for copy (bola8-brand-copy) or map logic (latam-map-engine).
---

# Anti-AI-slop UI (Bola 8)

Direction (owner, 2026-12-08): **predictfully.app's layout language in Solana colours**, playful 8-ball game
feel. Tokens live only in `app/globals.css` `@theme`; never hard-code a new hex in a component.

| token | hex | use |
|---|---|---|
| ink / noche | #14102b / #0a0816 | hero band, strip, dark sections |
| ice | #f6f4fc | page background |
| sky / deep | #9945ff / #7b2fe0 | header, links, focus ring (Solana purple) |
| sun / sun-line | #14f195 / #0b9f63 | main CTA and its hard shadow (Solana green) |
| up / down | #0f8a5f / #c92a4b | SÍ / NO only |

## Banned
- Blurred glow blobs and radial colour glows (`blur-3xl`, purple/cyan radial gradients) behind content.
- Glassmorphism (`backdrop-blur`) over data or the map.
- Big soft "floating" shadows (`shadow-xl/2xl`, 24px+ blur); use the hard bottom shadow `0 4px 0` of the buttons.
- Flat 1px grey dividers between every block, cards nested inside cards, emoji icons, filler marketing lines.
- Default fonts: display is Bungee, text Archivo, numbers DM Mono.

## Required
1. Every number (%, ¢, mUSDC, SOL, countdown) uses `font-mono`, which carries `tabular-nums`.
2. Buttons: `.btn` + `.btn-sol` / `.btn-si` / `.btn-no` / `.btn-blanco`; tap target ≥ 44 px (`min-h-11`).
3. Visible keyboard focus on every interactive element (3px purple outline).
4. Motion: one signature easing (`--ease-pop`), entrances ≤ 420 ms, everything off under `prefers-reduced-motion`.
5. A market card reads in 2 seconds: question, SÍ %, bar, at most 3 small facts.

## Loop (max 2 passes)
`node scripts/revisar-ui.cjs` (console errors, overflow, small targets, emoji, old name) → open the screenshots of the
REAL pages at 1366 and 390 px → fix → repeat once. A slop pattern found twice becomes a new "Banned" line here.
