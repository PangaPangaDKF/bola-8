---
name: latam-map-engine
description: Rules for the Bola 8 South America map (components/MapaMundo.tsx): only VE, CO and AR are interactive, the rest is a muted silhouette, no re-render on data ticks, keyboard and mobile safe. Use when editing the map or its pins and labels. Do NOT use for page copy or general styling.
---

# Bola 8 map (VE / CO / AR)

- Projection: `geoMercator` fitted to the South American countries (d3-geo + topojson-client, world-atlas 110m);
  no Mapbox, no tiles.
- Interactive: only `VE`, `CO`, `AR` — filled Solana green, `role="link"`, `tabIndex={0}`, Enter/Space navigate to
  `/pais/<code>`, `aria-label` "<país>: ver mercados y adivinar". Others: dark violet silhouette, not focusable.
- Pins: pulse + purple dot; label pills offset so VE and CO never overlap (check at 390 px).
- Performance: the component is `memo`; paths are computed once (`useMemo`); it never subscribes to prices or polls.
- Mobile: width follows its container (`min-w-0`, `viewBox`), never causes horizontal scroll.
- Country codes coming from a URL are validated against `["VE","CO","AR"]`; anything else goes to the home map.
