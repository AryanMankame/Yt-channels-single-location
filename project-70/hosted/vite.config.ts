import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The same app as one folder of files that can be published as a private page inside Claude. */
export default defineConfig({
  root: here("."),
  base: "./",
  plugins: [react(), tailwind()],
  resolve: { alias: { "@": here("../src") } },
  build: { outDir: here("./dist"), emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  preview: { port: 3072, strictPort: true },
});
