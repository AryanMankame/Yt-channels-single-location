// A plain file server for looking at the page on this computer. node tools/serve.mjs [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2", ".bin": "application/octet-stream", ".png": "image/png", ".jpg": "image/jpeg" };
export const serve = (port = 4170) => new Promise((ok) => {
  const s = createServer(async (q, r) => {
    let path = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = join(root, normalize(path));
    if (!file.startsWith(root)) return r.writeHead(403).end();
    try { const b = await readFile(file); r.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" }).end(b); } catch { r.writeHead(404).end("not here"); }
  }).listen(port, "127.0.0.1", () => ok(s));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) { const port = +(process.argv[2] ?? 4170); await serve(port); console.log(`http://127.0.0.1:${port}/page/`); }
