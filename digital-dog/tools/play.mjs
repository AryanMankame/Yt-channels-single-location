// Plays with him without a person: opens the page, runs the clock by hand and takes pictures.
// node tools/play.mjs <folder> '[{"size":[390,844],"steps":[{"run":2},{"shot":"a.png"},{"js":"dog.mind.begin(dog.mind.ask(\"sit\"))"}]}]'
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
const { chromium } = createRequire(import.meta.url)(process.env.PW ?? "playwright");
const [, , out, list] = process.argv, port = 8600 + Math.floor(Math.random() * 300), root = new URL("../", import.meta.url).pathname;
const server = spawn("node", ["tools/serve.mjs", port], { cwd: root, stdio: "ignore" }); await new Promise((r) => setTimeout(r, 400));
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let bad = 0;
await Promise.all(JSON.parse(list).map(async (job, n) => {
  const ctx = await browser.newContext({ viewport: { width: job.size[0], height: job.size[1] }, deviceScaleFactor: job.scale ?? 1, hasTouch: !!job.touch, isMobile: !!job.touch, reducedMotion: job.calm ? "reduce" : "no-preference", colorScheme: job.dark ? "dark" : "light" });
  let cdp, was = 0; const page = await ctx.newPage(), t0 = Date.now(); page.setDefaultTimeout(60000);
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) { bad++; console.log(n, m.type(), m.text().slice(0, 400)); } else if (m.type() === "log") console.log(n, m.text()); }); page.on("pageerror", (e) => { bad++; console.log(n, "ERROR", e.stack.slice(0, 600)); });
  // `at("head", [0, .6, .3])`: where a place on him, given in his standing shape, is on the screen. `on(point)`: the same for a place in the meadow.
  await page.addInitScript(`window.on = (v) => { const p = v.clone().project(dog.view.camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; }; window.at = (bone, v) => on(dog.rig.point(bone, dog.view.mid.clone().set(...v)));`);
  if (job.before) await page.addInitScript(job.before);
  await page.goto(`http://localhost:${port}/page/index.html`); await page.waitForFunction("window.dog || document.getElementById('bar').hidden"); if (!job.live && (await page.evaluate("!!window.dog"))) await page.evaluate("dog.pause()");
  console.log(n, "opened in", Date.now() - t0, "ms");
  for (const s of job.steps) {
    if (s.js) { const r = await page.evaluate(s.js); if (r !== undefined && s.say) console.log(n, s.say, JSON.stringify(r)); }
    if (s.run) await page.evaluate((t) => { for (let i = 0; i < t * 60; i++) window.dog.step(1 / 60); }, s.run);
    if (s.wait) await page.waitForTimeout(s.wait);
    if (s.tap) await page.click(s.tap); if (s.type) await page.keyboard.type(s.type); if (s.key) await page.keyboard.press(s.key);
    if (s.drag) { const [a, ...rest] = s.drag; await page.mouse.move(...a); await page.mouse.down(); for (const p of rest) { await page.mouse.move(...p, { steps: s.slow ?? 4 }); if (s.each) await page.evaluate((t) => { for (let i = 0; i < t * 60; i++) window.dog.step(1 / 60); }, s.each); } if (!s.keep) await page.mouse.up(); }
    // A finger that follows him: `pen` gives where on the screen, worked out afresh for every point.
    if (s.pen) { const n = s.times ?? 12; for (let i = 0; i < n; i++) { const p = await page.evaluate(`((k) => (${s.pen}))(${i / Math.max(1, n - 1)})`); await page.mouse.move(...p); if (i === 0) await page.mouse.down(); if (s.each) await page.evaluate((t) => { for (let j = 0; j < t * 60; j++) window.dog.step(1 / 60); }, s.each); } if (!s.keep) await page.mouse.up(); }
    if (s.up) await page.mouse.up();
    // Real fingers: `touch` is a list of moments, each a list of points (or words that give one).
    if (s.touch) { const c = (cdp ??= await ctx.newCDPSession(page)); for (const f of s.touch) { const pts = []; for (const p of f) pts.push(typeof p === "string" ? await page.evaluate(p) : p); await c.send("Input.dispatchTouchEvent", { type: pts.length > was ? "touchStart" : pts.length < was ? "touchEnd" : "touchMove", touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); was = pts.length; if (s.each) await page.evaluate((t) => { for (let j = 0; j < t * 60; j++) window.dog.step(1 / 60); }, s.each); if (s.pause) await page.waitForTimeout(s.pause); } }
    if (s.shot) { if (!job.live) await page.evaluate("dog.draw()"); await page.screenshot({ path: `${out}/${s.shot}`, timeout: 60000 }); }
  }
  await ctx.close();
}));
await browser.close(); server.kill(); process.exitCode = bad ? 1 : 0;
