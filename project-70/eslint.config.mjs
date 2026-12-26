import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Layer rules. The engine and library are plain TypeScript with no framework,
 * no network and no storage, so they can be tested and reasoned about alone.
 * The 3D world only draws a WorldState; it never reads personal data.
 */
const forbid = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

export default defineConfig([
  ...next,
  ...nextTs,
  globalIgnores([".next/**", "hosted/dist/**", "next-env.d.ts", "public/sw.js", "test-results/**", "playwright-report/**"]),
  forbid(["src/engine/**", "src/library/**", "src/lib/**"], [
    { group: ["react", "react-dom", "next", "next/*", "three", "@react-three/*", "zustand", "idb"], message: "Pure layer: no frameworks." },
    { group: ["@/data/*", "@/shell/*", "@/world/*", "@/server/*", "@/coach/*"], message: "Pure layer: no outward imports." },
  ]),
  forbid(["src/world/**"], [
    { group: ["@/data/*", "@/coach/*", "@/server/*", "@/shell/*", "@/library/*"], message: "The world only draws WorldState." },
  ]),
  forbid(["src/shell/**", "src/data/**", "src/coach/**", "src/world/**"], [
    { group: ["@/server/*"], message: "Server code never reaches the browser." },
  ]),
  {
    // three.js objects are changed in place, every frame, on purpose. React
    // never renders from them, so its immutability rule has nothing to protect.
    files: ["src/world/**"],
    rules: { "react-hooks/immutability": "off" },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
]);
