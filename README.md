# Skiff

[![CI](https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml/badge.svg)](https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

English | [Español](README.es.md)

Tools for developers and entrepreneurs, right inside the browser. Open source, built to learn in public.

Today it is an extension for Chromium-based browsers (Chrome, Brave, Edge...). The long-term idea is to get closer to a browser made for people who build things, step by step and without forcing anything.

> Status: early development. Not published on any store yet.

## What it does today

- **Command palette** in the side panel, opened with `Ctrl+Shift+K`.
- **Project spaces**: save the URLs of a project (localhost, repo, deployment, docs) and open them all with one click, grouped in tabs named after the project. A space also works as a routine: the dashboards you check every morning, opened at once.
- **Space templates** to start fast: daily check-in, weekly review, launch day and content day. They are just starting points, edit the URLs to your own tools.
- **Import and export** your spaces as a JSON file, to move them to another machine or keep them safe when reinstalling.
- **Quick tools** in the palette:
  - Copy the current tab as a Markdown link or copy its URL
  - Save a screenshot of the visible tab
  - Clear the cookies, storage and cache of the current site, and reload
  - Resize the window (mobile, tablet, laptop) or maximize it
  - Format or minify the JSON you have in the clipboard
  - Open `localhost:3000` and `localhost:5173`, duplicate the tab
- **English and Spanish interface**, picked automatically from your browser language.

## Install

For now you have to build it yourself:

    git clone https://github.com/davidbc01/skiffbrowser.git
    cd skiffbrowser
    npm install
    npm run build

Then:

1. Open your browser's extensions page (`chrome://extensions` or `brave://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick the `dist` folder.
4. Pin the extension and click its icon to open the panel.

## How to use it

- **Palette:** type to filter, arrow keys to move, `Enter` to run and `Esc` to clear.
- **Spaces:** in the "Spaces" tab, create one with a name and one URL per line, or pick a template to start from. If you leave out the protocol, `http` is used for localhost and `https` for everything else. Then open it from there or from the palette with "Open space: ...".
- **Import and export:** the buttons at the top of the "Spaces" tab save and load a `.json` file. When importing, if a space with the same name already exists, its URLs are updated instead of duplicating it.
- **Window sizes:** they set the outer size of the window, so browsers enforce a minimum width and the side panel takes part of the page. For real device emulation, use the DevTools device mode.

## Permissions

Skiff does not make any network requests and everything stays in your browser. Each permission has one job:

| Permission | Used for |
| --- | --- |
| `sidePanel` | Showing the palette in the side panel |
| `tabs`, `tabGroups` | Reading the title and URL of the current tab, and grouping the tabs of a space |
| `storage` | Saving your spaces locally |
| `clipboardWrite`, `clipboardRead` | Copying URLs and links, and formatting the JSON in your clipboard |
| `browsingData` | Clearing the data of the current site, only when you run that command |
| Access to all sites (optional) | Taking screenshots. It is only requested the first time you use that command |

## Roadmap

- [x] Side panel and command palette
- [x] Project spaces
- [x] Icon and extension branding
- [x] Import and export spaces
- [x] English and Spanish interface
- [x] Quick tools in the palette
- [x] Space templates for entrepreneurs
- [ ] More entrepreneur tools: UTM link builder, quick notes per space
- [ ] Developer tools with their own page: API client, JSON viewer
- [ ] Helper program in Rust for a local request inspector
- [ ] Explore a patched Chromium fork

## Why an extension and not a fork

Maintaining a Chromium fork means shipping security updates almost every week. For a personal project that is a lot of weight, so the value (the workflow) is built first as an extension, and a fork is only considered if it is really needed.

## Development

    npm run build        # builds into dist/
    npm run typecheck    # checks the types
    npm run icons        # regenerates the extension icons

Texts live in `extension/_locales/<lang>/messages.json`. To add a language, copy the `en` folder and translate it.

More details in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)