# Changelog

All notable changes to Skiff Browser are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.17.0]

### Added

- Export and import of the saved requests and variables of the API client, as a separate JSON file (`skiff-api-<date>.json`). The file includes the values of the variables, so it should not be shared if they hold tokens.

### Changed

- The saved requests are listed by name.
- The Inspector selects the new request after "Send again".

## [0.16.0]

### Added
- "Copy cURL" button in the API client. It copies the request as a curl command (bash quotes), with the variables already filled in.
- Saved requests in the API client. Give a request a name, press Save and load it later from the list. Saving with a name that already exists replaces that request, and up to 100 can be kept.
- Variables in the API client. Write `{{name}}` in the address, in the values of the headers or in the body, and it is replaced with the value you set in Variables when you send the request or copy it as cURL. A variable with no value stops the request and says which one it is.

### Changed
- Saved requests and variables are kept in the browser storage, without encryption. The responses are still never saved.

## [0.15.0]

### Added
- "Send again" button in the detail of a request of the inspector. The helper sends the request through the proxy, so it shows up in the list as a new request with its own answer. It is not available when the proxy is stopped, when the body is binary or was cut, or when the request asks to change protocol (WebSockets).
- `replay` message in the helper (now version 0.3.0). It refuses requests that are not well formed and only reaches the server of the proxy.
- The Inspector tab checks the version of the helper. If it is older than the one this version of Skiff needs, it says so, shows the command to rebuild it and does not let you start the proxy.

### Changed
- Buttons that cannot be used right now look dimmed.
- After updating, run the helper install command again so the helper is rebuilt.

### Fixed
- The sources of the helper end with a final newline, so the format check of the `Helper` workflow passes on Linux.

## [0.14.0]

### Added
- Request inspector in the Inspector tab. Start a reverse proxy in front of a local server (for example, port 8080 in front of `localhost:3000`) and see every request and response that goes through it: method, path, status, time, headers and bodies, with JSON indented.
- Filter the list by path, method or status, copy a request as cURL, copy a response body, or open it in the JSON viewer.
- Reverse proxy in the helper (now version 0.2.0), with `start` and `stop` messages and an event for each request, response and failure. It only listens on your computer and only forwards to addresses of your computer. WebSockets and hot reload go through as a tunnel.
- If the server does not answer, the browser gets a 502 with an explanation and the request shows as "No answer" in the list.

### Changed
- After updating, run the helper install command again so the helper is rebuilt.
- The Inspector tab hides the introduction once the helper is connected.

## [0.13.0]

### Added
- Helper written in Rust in `helper/`, which the extension talks to through native messaging. For now it answers a ping with its version.
- Install script for Windows (`helper/install.ps1`) that builds the helper and registers it in Brave, Chrome and Edge for one extension id. It can also remove the registration.
- Inspector tab on the same page, with the "Open request inspector" command. It shows whether the helper is installed and gives you the command for your extension.
- CI for the helper: format, lint, tests and build on Linux and Windows.

### Changed
- New permission `nativeMessaging`. Skiff only uses it to talk to its own helper, and nothing happens until you install it.

## [0.12.0]

### Added
- API client in the second tab of the JSON viewer page, opened with the "Open API client" command. Pick a method, type the address, add headers and a body, and send. It shows the status, the time, the size, the response headers and the body, formatted if it is JSON.
- Buttons to copy the response and to open it in the JSON viewer.
- A JSON body gets a JSON content type unless you set one. A request with no answer after 30 seconds is cancelled, and you can cancel one yourself while it is on its way.
- The permission is asked for one host at a time, the first time you call it, and it covers every port of that host.

### Changed
- The page now has two tabs, JSON and API, and the title of the browser tab follows the one you are on.
- Requests are sent without cookies, and nothing is saved.

## [0.11.0]

### Added
- JSON viewer in its own page, opened with the "Open JSON viewer" command. If the clipboard holds JSON, the page starts with it.
- Collapsible tree with a color for each type of value, search over keys and values, and buttons to copy the path (like `$.users[0].name`) or the value of any node.
- Paste, open a file or drop a file on the text box. Format, minify, copy and clear.
- Line and column of the error when the JSON is not valid.
- Big documents are drawn little by little, so the page stays fast.

### Changed
- The build compiles the script of the new page.

## [0.10.0]

### Added
- UTM link builder in its own tab: source, medium and campaign (required), term and content (optional). It starts with the address of the current tab, shows the result while you type and remembers the last source, medium and campaign.
- Quick notes for each space. The spaces list shows the first line, the palette can copy them, and they travel in the import and export file.

### Changed
- The tabs of the panel keep only their labels when the panel is very narrow, so none of them gets cut.

## [0.9.0]

### Added
- Developer tools that work on the clipboard: Base64 and URL encoding and decoding, JWT decoding (without checking the signature), UUID generation, and conversion between Unix timestamps and dates.
- DevOps and security tools: random secret and strong password generation, SHA-256 hash of the clipboard, and checks of the current site on Security Headers, SSL Labs, Observatory, VirusTotal, PageSpeed, DNS Checker and the Wayback Machine.
- Tab tools: copy the tab title, copy all tabs as a Markdown list, and close duplicate tabs.
- Privacy notes, and notes about the JWT tool and responsible use of the security checks, in the README.

## [0.8.0]

### Added
- Stacks: Front end, Back end, Astro, Laravel, Node and TypeScript, DevOps, Security and Git. Each one adds links and commands to the palette, and can be switched on or off.
- Your own commands: links that open in a new tab and texts that are copied to the clipboard.
- Space templates for Astro and Laravel development.

### Changed
- The palette shows only the commands of the active stacks, with a badge. Searching also looks through the stacks that are off.

## [0.7.0]

### Added
- Brand palette taken from the icon, with light and dark themes that follow the system.
- Own icon set: one icon for every command and action.
- Header with the logo and a wave line, and a footer with keyboard hints.
- Empty state for spaces, and status messages with success and error icons.
- Logo in SVG and a social preview image for the repository.

### Changed
- Redesigned the palette, the spaces list and the form.
- Space actions are now icon buttons with tooltips and accessible labels.
- Selected command is marked with an accent bar and an Enter key hint.

## [0.6.0]

### Added
- Quick tools: copy the tab as a Markdown link, clear site data and reload, save a screenshot, resize the window to mobile, tablet or laptop sizes, maximize the window, and format or minify the JSON in the clipboard.
- Space templates: daily check-in, weekly review, launch day and content day.

## [0.5.0]

### Added
- English and Spanish interface, using the browser language.

## [0.1.0] to [0.4.0]

### Added
- Side panel with a command palette and the `Ctrl+Shift+K` shortcut.
- Spaces: saved sets of URLs that open as a named tab group.
- Import and export of spaces as JSON.
- Extension icon.
- MIT license, CI, issue and pull request templates, and contributing guide.
