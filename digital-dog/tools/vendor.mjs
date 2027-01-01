// Makes page/vendor/three.js, the 3D library with only the parts the page uses, and copies the fonts.
import { build } from "esbuild";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
const at = (p) => new URL(`../${p}`, import.meta.url).pathname, used = new Set();
for (const f of readdirSync(at("page/js"))) {
  const s = readFileSync(at(`page/js/${f}`), "utf8"); if (!/from "three"/.test(s)) continue;
  for (const [, n] of s.matchAll(/\bT\.([A-Z]\w+)/g)) used.add(n);
  for (const [, list] of s.matchAll(/import \{([^}]+)\} from "three"/g)) for (const n of list.split(",")) used.add(n.trim());
}
mkdirSync(at("page/vendor"), { recursive: true }); mkdirSync(at("page/fonts"), { recursive: true });
await build({ stdin: { contents: `export { ${[...used].sort().join(", ")} } from "three";`, resolveDir: at(".") }, bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "inline", outfile: at("page/vendor/three.js") });
copyFileSync(at("node_modules/three/LICENSE"), at("page/vendor/three-LICENSE.txt"));
for (const [a, b] of [["latin-600", "latin-600"], ["latin-700", "latin-700"], ["devanagari-700", "devanagari-700"]]) copyFileSync(at(`node_modules/@fontsource/baloo-2/files/baloo-2-${a}-normal.woff2`), at(`page/fonts/baloo-2-${b}.woff2`));
copyFileSync(at("node_modules/@fontsource/baloo-2/LICENSE"), at("page/fonts/baloo-2-LICENSE.txt"));
console.log([...used].sort().join(" "), (statSync(at("page/vendor/three.js")).size / 1024).toFixed(0), "KB");
