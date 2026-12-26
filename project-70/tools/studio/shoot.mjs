// Photographs the studio page. Usage: node tools/studio/shoot.mjs <outDir> name:WxH@scale:query ...
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");
const [out, ...shots] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const shot of shots) {
  const [name, frame, query = ""] = shot.split(":");
  const [box, scale = "1"] = frame.split("@");
  const [width, height] = box.split("x").map(Number);
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(scale) });
  const problems = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) problems.push(m.text().slice(0, 1200));
  });
  page.on("pageerror", (e) => problems.push(String(e).slice(0, 800)));
  const t0 = Date.now();
  await page.goto(`http://localhost:5199/?${query}`);
  try {
    await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 60000 });
    await page.waitForTimeout(Number(process.env.SETTLE ?? 1500));
    await page.screenshot({ path: `${out}/${name}.png` });
  } catch (e) {
    problems.push(String(e).slice(0, 300));
  }
  const failed = await page.evaluate(() => window.failed ?? null);
  console.log(`${name} ${Date.now() - t0}ms${failed ? ` FAILED: ${failed}` : ""}`);
  for (const p of [...new Set(problems)].slice(0, 6)) console.log("   ", p.replace(/\n/g, "\n    "));
  await page.close();
}
await browser.close();
