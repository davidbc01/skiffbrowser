# Skiff site

The website of Skiff, in English and Spanish. It is an [Astro](https://astro.build) project that lives in this folder, apart from the extension.

```bash
cd site
npm install
npm run dev       # http://localhost:4321
npm run build     # writes the static site to dist/
```

It needs Node.js 22.23.4 or newer.

- Pages: `src/pages/` (English at `/`, Spanish at `/es/`).
- Texts: `src/i18n/en.ts` and `src/i18n/es.ts`. The two files must have the same shape.
- Styles: `src/styles/global.css`.
- Screenshots: `public/screenshots/`, copied from `docs/screenshots/`.

The site is published with Vercel, with `site` as the root directory of the project.
