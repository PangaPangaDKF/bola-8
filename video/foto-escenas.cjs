const [, , PW, CH, HTML, OUT] = process.argv;
const { chromium } = require(PW);
(async () => { const b = await chromium.launch({ executablePath: CH }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [e, luz] of [[1, 1], [1, 0], [2, 0], [2, 1], [3, 1]]) { await p.goto(`file://${HTML}?e=${e}&luz=${luz}`, { waitUntil: "networkidle" }); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/e${e}_${luz ? "luz" : "oscuro"}.png` }); }
  await b.close(); console.log("ok"); })();
