// Takes pictures of a page. node tools/shot.mjs <path> <out.png> [width] [height] [scale]
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const { chromium } = createRequire("/")(process.env.PW ?? "playwright");
const jobs = process.argv[2].startsWith("[") ? JSON.parse(process.argv[2]) : [process.argv.slice(2)];
const port = 4200 + (process.pid % 700), s = await serve(port);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await Promise.all(jobs.map(async ([path, out, w = 1200, h = 900, k = 1]) => {
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +k });
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
  p.on("pageerror", (e) => console.log("broke:", e.message, (e.stack ?? "").split("\n")[1]));
  await p.goto(`http://127.0.0.1:${port}${path}`);
  await p.waitForFunction(() => document.title === "ready", null, { timeout: 60000 }).catch(() => console.log("never ready:", path));
  await p.screenshot({ path: out });
  await p.close();
}));
await b.close(); s.close();
