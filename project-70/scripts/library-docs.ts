import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

/** npm run library:docs. Writes the library, as it is in the code, into its document. */
const root = fileURLToPath(new URL("..", import.meta.url));
const file = `${root}docs/INTERVENTION_LIBRARY.md`;
const server = await createServer({ root, configFile: false, logLevel: "warn", appType: "custom", resolve: { alias: { "@": `${root}src` } }, server: { middlewareMode: true, hmr: false, ws: false } });
try {
  const { END, libraryMarkdown, START } = (await server.ssrLoadModule("/scripts/library-markdown.ts")) as typeof import("./library-markdown");
  const old = readFileSync(file, "utf8");
  const [from, to] = [old.indexOf(START), old.indexOf(END)];
  if (from < 0 || to < from) throw new Error(`No place for the library in ${file}`);
  writeFileSync(file, old.slice(0, from) + libraryMarkdown() + old.slice(to + END.length));
} finally {
  await server.close();
}
