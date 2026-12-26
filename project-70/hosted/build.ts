import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";

/** npm run hosted:build. Builds the files, then writes the first screen into the page. */
const configFile = fileURLToPath(new URL("./vite.config.ts", import.meta.url));
const page = fileURLToPath(new URL("./dist/index.html", import.meta.url));

await build({ configFile, logLevel: "warn" });
const server = await createServer({ configFile, logLevel: "warn", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false } });
try {
  const { first } = (await server.ssrLoadModule("/first.tsx")) as typeof import("./first");
  const html = readFileSync(page, "utf8");
  if (!html.includes("<!--first-->")) throw new Error("index.html has no place for the first screen");
  // A stylesheet needs no cross-origin rules, and asking for them can only break it inside a frame.
  writeFileSync(page, html.replace('rel="stylesheet" crossorigin', 'rel="stylesheet"').replace("<!--first-->", () => first()));
} finally {
  await server.close();
}
