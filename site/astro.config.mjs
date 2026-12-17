import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://skiffbrowser.vercel.app",
  trailingSlash: "always",
  build: { format: "directory" },
  devToolbar: { enabled: false },
});
