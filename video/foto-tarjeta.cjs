const [, , PW, CH, HTML, PNG] = process.argv;
const { chromium } = require(PW);
(async () => { const b = await chromium.launch({ executablePath: CH }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto("file://" + HTML, { waitUntil: "networkidle" }); await p.waitForTimeout(800); await p.screenshot({ path: PNG }); await b.close(); console.log("ok"); })();
