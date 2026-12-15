import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

// Archivos estáticos (manifest, html, css)
await cp("extension", "dist", { recursive: true });

// Código TypeScript
await build({
  entryPoints: ["src/background.ts", "src/sidepanel.ts"],
  outdir: "dist",
  bundle: true,
  format: "esm",
  target: "chrome114",
  sourcemap: true,
  logLevel: "info",
});