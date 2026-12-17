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
  English · <a href="README.es.md">Español</a> · <a href="https://skiffbrowser.vercel.app/">Website</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/palette-dark-en.png" />
    <img src="docs/screenshots/palette-light-en.png" width="250" alt="Skiff command palette" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/stacks-dark-en.png" />
    <img src="docs/screenshots/stacks-light-en.png" width="250" alt="Skiff stacks" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/spaces-dark-en.png" />
    <img src="docs/screenshots/spaces-light-en.png" width="250" alt="Skiff spaces" />
  </picture>
</p>

## What is Skiff?

Skiff is an open-source side project to learn how far a Chromium browser can be pushed for people who build things. It starts as an extension that works in Chrome, Brave, Edge and any other Chromium-based browser, and it grows step by step.

Most of what it does, a browser can already do somewhere in its menus. Skiff puts it behind one shortcut and one search box, groups it into routines, and adapts it to the stack you work with.

## Features

- **Command palette.** Press `Ctrl+Shift+K`, type, press `Enter`. Accent-insensitive search, arrow keys to move, `Esc` to clear.
- **Spaces.** A saved set of URLs that opens as one tab group, with the name of the space as the group title. A routine is just a space. Each space can have quick notes, and the palette can copy them.
- **Templates.** Start a space from a ready-made routine: daily check-in, weekly review, launch day, content day, or an Astro or Laravel development setup.
- **Stacks.** Switch on the stacks you work with: Front end, Back end, Astro, Laravel, Node and TypeScript, DevOps, Security and Git. Each one adds its documentation links, its common commands to copy and its own tools to the palette. The commands of the stacks that are off are still found when you search.
- **Your own commands.** Add the links you open every day and the texts you paste all the time.
- **UTM link builder.** Add `utm_source`, `utm_medium`, `utm_campaign` and, if you want, `utm_term` and `utm_content` to any link. It starts with the address of your current tab, shows the result as you type and remembers your last source, medium and campaign.
- **JSON viewer.** A page in its own tab, opened from the palette. Paste, drop or open a JSON file and explore it as a collapsible tree, with a different color for each type of value. Search keys and values, copy the path (like `$.users[0].name`) or the value of any node, and format or minify the text. If the JSON is invalid it tells you the line and the column. Big documents are drawn little by little, so the page stays fast.
- **API client.** The second tab of the same page, opened from the palette. Pick a method, type the address, add headers and a body, and press Send (or `Ctrl+Enter`). You see the status, the time, the size, the response headers and the body, formatted if it is JSON, and you can send the response to the JSON viewer. Requests go out without cookies, and responses are never saved. You can also:
  - Copy the request as a cURL command.
  - Export and import of the saved requests and variables as a separate JSON file (`skiff-api-<date>.json`). The file includes the values of the variables, so do not share it if they hold tokens. The saved requests are listed by name.
  - Save a request with a name and load it later.
  - Use variables like `{{baseUrl}}` or `{{token}}` in the address, in the values of the headers and in the body, so you can change server or token in one place.
- **Request inspector (needs the helper).** The third tab of the same page. The helper is a small program written in Rust that runs on your computer and that Skiff talks to through native messaging. Start a reverse proxy in front of your local server (for example, port 8080 in front of `localhost:3000`), use your app through the proxy, and the tab lists every request: method, path, status, time, headers and bodies, with JSON indented. Filter the list, copy a request as cURL, send it again with one click, copy a response body or open it in the JSON viewer. The tab also tells you whether the helper is installed and up to date, and gives you the command to install it. Nothing else in Skiff needs the helper.
- **Quick tools.**
  - Open localhost:3000 or localhost:5173, or GitHub.
  - Copy the tab URL, the tab title, or the tab as a Markdown link. Copy all the tabs of the window as a Markdown list.
  - Duplicate a tab, or close the duplicate tabs of the window.
  - Clear the site data of the current site and reload.
  - Save a screenshot of the visible tab.
  - Resize the window to mobile, tablet or laptop sizes, or maximize it.
  - Format or minify the JSON in your clipboard.
- **Developer tools.** They work on the clipboard and run on your machine.
  - Base64 and URL encoding and decoding.
  - Decode a JWT: header, payload and the dates of `exp`, `iat` and `nbf`. The signature is not verified.
  - Copy a new UUID.
  - Convert a Unix timestamp to a date and back, or copy the current timestamp.
- **DevOps and security tools.**
  - Copy a random secret (64 hex characters) or a strong password, generated with the browser's secure random generator.
  - SHA-256 hash of the clipboard.
  - Check the site of the current tab on Security Headers, SSL Labs, Observatory, VirusTotal, PageSpeed, DNS Checker or the Wayback Machine.
- **Import and export.** Back up your spaces, with their notes, as a JSON file and move them between browsers.
- **Light and dark themes.** It follows the theme of your system.
- **English and Spanish.** The interface uses your browser language.

## Install

Skiff is not in the Chrome Web Store yet, so you install it by hand. There are two ways.

**Option 1: download the release (no Node.js needed).** Download the ZIP file from the [latest release](https://github.com/davidbc01/skiffbrowser/releases/latest) and unzip it. You need a Chromium-based browser (version 114 or newer).

**Option 2: build it from source.** You need Node.js 20 or newer and a Chromium-based browser (version 114 or newer).

```bash
git clone https://github.com/davidbc01/skiffbrowser.git
cd skiffbrowser
npm ci
npm run build
```

Then, in your browser:

1. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder (option 1) or the `dist` folder (option 2).
4. Click the Skiff icon, or press `Ctrl+Shift+K`.

If the shortcut does nothing, another extension may be using it. You can change it in `chrome://extensions/shortcuts`.

### The helper (optional, Windows)

The helper is built from the `helper` folder of the repository, so if you installed Skiff from the release ZIP you also need a copy of the repository (`git clone`) for it, and you run the command from its folder. You need [Rust](https://rustup.rs). Open the Inspector tab of Skiff (the "Open request inspector" command in the palette): it shows the exact command for your installation. It builds the helper and registers it in Brave, Chrome and Edge for your extension only. After updating Skiff, run the command again so the helper is rebuilt: the Inspector tab tells you when the helper is older than the one Skiff needs. More details in [helper/README.md](helper/README.md).

## Permissions and privacy

Skiff asks for the minimum it needs, and each permission is tied to a feature. There is no server and no analytics, and the extension makes no network requests by itself. The API client sends only the request you write, when you press Send, and without cookies. Your spaces and their notes, your stacks, your own commands, your last UTM values and the requests and variables you choose to save in the API client are stored in your browser, without encryption. The responses of the API client, the JSON you open in the viewer and the requests and responses of the inspector are never saved or sent anywhere else: the inspector keeps them in the memory of its tab only. The helper runs on your computer, and only the Skiff extension with the id you installed it for can start it. Its proxy listens only on your own computer (127.0.0.1) and only forwards to addresses of your own computer.

| Permission | Why it is needed |
| --- | --- |
| `sidePanel` | Shows the palette in the browser side panel. |
| `tabs` | Opens, duplicates, closes and reads the tabs used by commands, spaces and the UTM builder. |
| `tabGroups` | Opens a space as a named tab group. |
| `storage` | Saves your spaces, stacks, own commands, saved requests, variables and last UTM values in your browser. |
| `clipboardRead`, `clipboardWrite` | Copy URLs, links and generated values, transform the text of the clipboard, and start the JSON viewer with the JSON you have copied. |
| `browsingData` | Clears the cookies and storage of the current site. Only runs when you pick that command. |
| `nativeMessaging` | Talks to the Skiff helper, a program you install yourself. Nothing happens until you install it and start the proxy from the Inspector tab. |
| Optional: other sites | Asked for only when a feature needs it: all sites the first time you take a screenshot, and one host at a time the first time you call it from the API client. |

The checks on Security Headers, SSL Labs and the other services open their page in a new tab, with the address of the site you are on. They only run when you choose them. The page you open belongs to that service, so its own privacy policy applies.

## Notes

- The window size commands set the outer size of the window. The browser has a minimum width and the side panel takes part of it, so the page can end up narrower than the preset.
- Clearing site data affects only the origin of the active tab.
- The JWT tool only decodes. It never checks the signature, so do not use it to decide whether a token can be trusted.
- The security snippets and checks are for sites and servers that you own or that you have permission to test.
- The UTM builder replaces any `utm_*` parameter the link already had and turns spaces into hyphens. It keeps upper and lower case, because analytics tools treat them as different values.
- The JSON viewer reads numbers like the browser does, so integers bigger than 2^53 can lose precision in the tree. The text on the left is never changed unless you press Format or Minify.
- The API client asks for permission for one host at a time, and the permission covers every port of that host (allowing `localhost` covers `localhost:3000` and `localhost:5173`). A request with no answer after 30 seconds is cancelled.
- The API client sends no cookies, and the browser decides some headers itself (like `Cookie`, `Host` or `Origin`), so those cannot be set. Responses are read as UTF-8 text, binary files are not shown, and only the first 500,000 characters of a body are drawn.
- Variables are written as `{{name}}`, with letters, numbers, `_`, `-` or `.`, starting with a letter or `_`. They are replaced in the address, in the values of the headers and in the body, when you send the request or copy it as cURL. A `{{name}}` with no value stops the request, so a typo never reaches the server. A saved request keeps the `{{name}}`, not its value. Saving with a name that already exists replaces that request, and you can keep up to 100.
- Saved requests and variables are stored in your browser without encryption. Do not keep secrets of real accounts there: use test tokens.
- Copy as cURL uses bash quotes: in PowerShell, write `curl.exe` and it works the same.
- Call only APIs that you own or that you have permission to use.
- The inspector reads plain http only (not https) and only servers on your own computer. Open `http://localhost:<proxy port>` in your browser instead of your server's address. The proxy asks your server for uncompressed answers and changes the `Host` header to the server's. The list keeps the last 500 requests and shows the first 100 KB of each body; binary and compressed bodies are not shown. WebSockets and hot reload (like Vite's) go through the proxy, but their messages are not logged. The proxy runs while the Inspector tab is open, and starting it clears the list.
- "Send again" sends the request through the proxy, so the new one shows up in the list with its own answer. It needs the proxy to be running, and it is not available for requests with a binary or cut body, or for WebSockets. The server receives the request again, so think twice before repeating one that changes data.
- Use the inspector only with servers that you own or that you have permission to test.
- The helper is only tested on Windows for now. The installer is a PowerShell script, and it registers the helper for the current user, so it does not need administrator rights.

## Development

```bash
npm run build       # bundles src/ and copies extension/ to dist/
npm run typecheck   # tsc --noEmit
npm run icons       # regenerates the PNG icons from scripts/generate-icons.mjs
```

The source is TypeScript bundled with esbuild. Texts live in `extension/_locales/{en,es}/messages.json`, and the two files must have the same keys. The CI workflow runs the typecheck and the build on every push and pull request.

The stacks are plain data in `src/catalog.ts`, the local tools live in `src/devtools.ts` and the UTM builder in `src/utm.ts`. The page with the JSON viewer, the API client and the inspector is `extension/workbench.html`, with its code in `src/workbench.ts` (the page and the viewer), `src/apiclient.ts` (the client) and `src/inspector.ts` (the inspector). The logic that does not touch the page lives in `src/json.ts`, `src/api.ts`, `src/saved.ts` (saved requests, variables and cURL), `src/helper.ts` (talking to the helper) and `src/inspect.ts` (the log of requests). Adding a link or a snippet to a stack is a one-line change.

The helper is a separate Rust project in `helper/`, with its own checks:

```bash
cd helper
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check
```

## Roadmap

- [x] Side panel and command palette
- [x] Spaces, with import and export
- [x] Icon, brand palette and light and dark themes
- [x] English and Spanish
- [x] Quick tools and space templates
- [x] Stack profiles and your own commands
- [x] Tools for developers, DevOps and security
- [x] UTM link builder and quick notes for each space
- [x] JSON viewer in its own page
- [x] API client in the same page
- [x] Helper written in Rust, connected through native messaging
- [x] Request inspector: reverse proxy for your dev server, in the helper
- [ ] Patched Chromium build (optional, at the very end)

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; it is short.

## License

[MIT](LICENSE)
