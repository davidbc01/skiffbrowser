<p align="center">
  <img src="docs/logo.svg" width="96" height="96" alt="Skiff logo" />
</p>

<h1 align="center">Skiff Browser</h1>

<p align="center">
  A command palette and a toolbox for developers and entrepreneurs, living in your browser's side panel.
</p>

<p align="center">
  <a href="https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml"><img src="https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
  <img src="https://img.shields.io/badge/manifest-v3-2457c9" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/chromium-114%2B-2457c9" alt="Chromium 114+" />
</p>

<p align="center">
  English · <a href="README.es.md">Español</a>
</p>

<p align="center">
  <img src="docs/screenshots/palette.png" width="300" alt="Skiff command palette" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/spaces.png" width="300" alt="Skiff spaces" />
</p>

## What is Skiff?

Skiff is an open-source side project to learn how far a Chromium browser can be pushed for people who build things. It starts as an extension that works in Chrome, Brave, Edge and any other Chromium-based browser, and it grows step by step.

Most of what it does, a browser can already do somewhere in its menus. Skiff puts it behind one shortcut and one search box, and lets you group it into routines.

## Features

- **Command palette.** Press `Ctrl+Shift+K`, type, press `Enter`. Accent-insensitive search, arrow keys to move, `Esc` to clear.
- **Spaces.** A saved set of URLs that opens as one tab group, with the name of the space as the group title. A routine is just a space.
- **Templates.** Start a space from a ready-made routine: daily check-in, weekly review, launch day or content day.
- **Quick tools.**
  - Open localhost:3000 or localhost:5173, or GitHub.
  - Copy the tab URL, or copy the tab as a Markdown link.
  - Duplicate the tab.
  - Clear the site data of the current site and reload.
  - Save a screenshot of the visible tab.
  - Resize the window to mobile, tablet or laptop sizes, or maximize it.
  - Format or minify the JSON in your clipboard.
- **Import and export.** Back up your spaces as a JSON file and move them between browsers.
- **Light and dark themes.** It follows the theme of your system.
- **English and Spanish.** The interface uses your browser language.

## Install

Skiff is not in the Chrome Web Store yet, so you load it from source.

Requirements: Node.js 20 or newer and a Chromium-based browser (version 114 or newer).

```bash
git clone https://github.com/davidbc01/skiffbrowser.git
cd skiffbrowser
npm ci
npm run build
```

Then, in your browser:

1. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.
4. Click the Skiff icon, or press `Ctrl+Shift+K`.

If the shortcut does nothing, another extension may be using it. You can change it in `chrome://extensions/shortcuts`.

## Permissions

Skiff asks for the minimum it needs, and each permission is tied to a feature. Nothing leaves your browser: there is no server, no analytics and no network request made by the extension.

| Permission | Why it is needed |
| --- | --- |
| `sidePanel` | Shows the palette in the browser side panel. |
| `tabs` | Opens, duplicates and reads the tabs used by commands and spaces. |
| `tabGroups` | Opens a space as a named tab group. |
| `storage` | Saves your spaces in your browser. |
| `clipboardRead`, `clipboardWrite` | Copy URLs and Markdown links, and format or minify JSON from the clipboard. |
| `browsingData` | Clears the cookies and storage of the current site. Only runs when you pick that command. |
| Optional: all sites | Requested only the first time you take a screenshot, because capturing a tab needs it. |

## Notes

- The window size commands set the outer size of the window. The browser has a minimum width and the side panel takes part of it, so the page can end up narrower than the preset.
- Clearing site data affects only the origin of the active tab.

## Development

```bash
npm run build       # bundles src/ and copies extension/ to dist/
npm run typecheck   # tsc --noEmit
npm run icons       # regenerates the PNG icons from scripts/generate-icons.mjs
```

The source is TypeScript bundled with esbuild. Texts live in `extension/_locales/{en,es}/messages.json`, and the two files must have the same keys. The CI workflow runs the typecheck and the build on every push and pull request.

## Roadmap

- [x] Side panel and command palette
- [x] Spaces, with import and export
- [x] Icon, brand palette and light and dark themes
- [x] English and Spanish
- [x] Quick tools and space templates
- [ ] Stack profiles: ready-made sets of commands and spaces for front end, back end, Astro, Laravel and more
- [ ] More tools for developers, DevOps and security
- [ ] UTM link builder and quick notes for each space
- [ ] Page with a JSON viewer and an API client
- [ ] Helper written in Rust (native messaging) with a local request inspector
- [ ] Patched Chromium build (optional, at the very end)

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; it is short.

## License

[MIT](LICENSE)