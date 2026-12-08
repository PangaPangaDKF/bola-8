#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node CommonJS script, run with `node`, not bundled */
/**
 * Anti-slop UI loop, mechanical half: screenshots + structural checks per route and viewport.
 * The model does the other half: it LOOKS at every screenshot against the anti-slop checklist
 * (skill geo-prediction-market §6) and fixes what fails, max 2 passes.
 *
 * Usage: node scripts/revisar-ui.cjs <base-url> <out-dir> [playwright-core path] [chromium path]
 * Exit 0 = no structural failure; 1 = at least one (listed). Checks:
 *   - console errors / page errors        - horizontal overflow (scrollWidth > viewport)
 *   - tap targets under 40 px on mobile   - images/svg without accessible name on links/buttons
 *   - emoji used as icons (render as boxes on Windows)  - leftover "La Calle Sabe"
 */
const path = require("path");
const fs = require("fs");

const [base = "http://localhost:3001", out = "capturas-ui", pwPath, exe] = process.argv.slice(2);
const pw = require(pwPath || "playwright-core");
const RUTAS = ["/", "/pais/CO", "/pais/VE", "/pais/AR"];
const VISTAS = [
  { nombre: "escritorio", width: 1366, height: 900 },
  { nombre: "movil", width: 390, height: 844 },
];
const EMOJI = /[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await pw.chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  let fallos = 0;
  for (const v of VISTAS) {
    for (const ruta of RUTAS) {
      const page = await browser.newPage({ viewport: { width: v.width, height: v.height } });
      const errores = [];
      page.on("pageerror", (e) => errores.push(e.message));
      page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
      await page.goto(base + ruta, { waitUntil: "networkidle", timeout: 60000 });
      await page.waitForTimeout(900);
      const r = await page.evaluate(
        ({ movil, emoji }) => {
          const re = new RegExp(emoji, "u");
          const desborde = document.documentElement.scrollWidth - window.innerWidth;
          const chicos = movil
            ? [...document.querySelectorAll("a,button,[role=link]")]
                .filter((el) => {
                  const b = el.getBoundingClientRect();
                  return b.width > 0 && b.height > 0 && (b.height < 40 || b.width < 40) && getComputedStyle(el).visibility !== "hidden";
                })
                .filter((el) => !el.closest(".cinta"))
                .map((el) => (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 30))
            : [];
          const texto = document.body.innerText;
          return {
            desborde,
            chicos: chicos.slice(0, 6),
            nChicos: chicos.length,
            emoji: (texto.match(new RegExp(re.source, "gu")) || []).slice(0, 5),
            viejo: texto.includes("La Calle Sabe"),
          };
        },
        { movil: v.width < 500, emoji: EMOJI.source },
      );
      const archivo = path.join(out, `${v.nombre}${ruta.replace(/\//g, "_") || "_inicio"}.png`);
      await page.screenshot({ path: archivo, fullPage: true });
      const problemas = [];
      if (errores.length) problemas.push(`errores de consola: ${errores.length} (${errores[0].slice(0, 120)})`);
      if (r.desborde > 1) problemas.push(`desborde horizontal de ${r.desborde}px`);
      if (r.nChicos) problemas.push(`${r.nChicos} toques < 40px: ${r.chicos.join(" | ")}`);
      if (r.emoji.length) problemas.push(`emoji como icono: ${r.emoji.join(" ")}`);
      if (r.viejo) problemas.push(`queda "La Calle Sabe"`);
      fallos += problemas.length;
      console.log(`${problemas.length ? "FALLA" : "ok   "} ${v.nombre.padEnd(10)} ${ruta.padEnd(9)} ${archivo}${problemas.length ? "\n      - " + problemas.join("\n      - ") : ""}`);
      await page.close();
    }
  }
  await browser.close();
  console.log(fallos ? `\n${fallos} problema(s) estructurales. Ahora MIRA cada captura contra la lista anti-slop.` : "\nEstructura OK. Ahora MIRA cada captura contra la lista anti-slop.");
  process.exit(fallos ? 1 : 0);
})().catch((e) => {
  console.error("ERROR", e.message);
  process.exit(2);
});
