import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

// Static files (manifest, html, css, icons, locales)
await cp("extension", "dist", { recursive: true });

// TypeScript code
await build({
  entryPoints: ["src/background.ts", "src/sidepanel.ts", "src/workbench.ts"],
  outdir: "dist",
  bundle: true,
  format: "esm",
  target: "chrome114",
  sourcemap: true,
  logLevel: "info",
});