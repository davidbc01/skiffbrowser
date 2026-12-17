export const en = {
  lang: "en",
  paths: {
    home: "/",
    privacy: "/privacy/",
    otherHome: "/es/",
    otherPrivacy: "/es/privacidad/",
  },
  meta: {
    homeTitle: "Skiff: a command palette and toolbox for developers",
    homeDescription:
      "Skiff is an open-source command palette and toolbox for Chrome, Brave and Edge, with a JSON viewer, an API client and a request inspector.",
    privacyTitle: "Privacy policy · Skiff",
    privacyDescription:
      "The Skiff extension has no server and no analytics. This page explains what it keeps on your computer, why it asks for each permission, and what this website measures.",
  },
  nav: {
    skip: "Skip to the content",
    label: "Main",
    features: "What it does",
    install: "Install",
    privacy: "Privacy",
    github: "GitHub",
    otherLang: "Español",
    otherLangName: "Leer en español",
    theme: "Dark theme",
  },
  hero: {
    title: "A command palette for people who build things.",
    lead: "Skiff lives in your browser's side panel. Press `Ctrl+Shift+K`, type what you need and press `Enter`.",
    more: "It works in Chrome, Brave, Edge and any other Chromium browser. Open source.",
    primary: "View on GitHub",
    secondary: "How to install it",
    facts: ["MIT license", "Manifest V3", "Chromium 114 or newer"],
    store: "Not in the Chrome Web Store yet.",
  },
  palette: {
    label: "Skiff demo",
    placeholder: "Type a command",
    inputLabel: "Search the commands of the demo",
    listLabel: "Commands",
    empty: "No command matches that.",
    note: "Demo: three commands run for real, the rest need the extension.",
    copied: "In Skiff this is copied to your clipboard. Here is one:",
    demo: "This one needs the extension: it works on your tabs or clipboard.",
    commands: [
      { id: "uuid", kind: "uuid", label: "Copy a new UUID", group: "Developer tools" },
      { id: "timestamp", kind: "timestamp", label: "Copy the current timestamp", group: "Developer tools" },
      { id: "secret", kind: "secret", label: "Copy a random secret", group: "DevOps and security" },
      { id: "jwt", kind: "demo", label: "Decode the JWT in the clipboard", group: "Developer tools" },
      { id: "base64", kind: "demo", label: "Base64 encode the clipboard", group: "Developer tools" },
      { id: "json", kind: "demo", label: "Format the JSON in the clipboard", group: "Developer tools" },
      { id: "viewer", kind: "demo", label: "Open the JSON viewer", group: "Workbench" },
      { id: "api", kind: "demo", label: "Open the API client", group: "Workbench" },
      { id: "inspector", kind: "demo", label: "Open the request inspector", group: "Workbench" },
      { id: "mdlink", kind: "demo", label: "Copy the tab as a Markdown link", group: "Quick tools" },
      { id: "dup", kind: "demo", label: "Duplicate the tab", group: "Quick tools" },
      { id: "shot", kind: "demo", label: "Save a screenshot of the visible tab", group: "Quick tools" },
      { id: "mobile", kind: "demo", label: "Resize the window to mobile", group: "Quick tools" },
      { id: "clear", kind: "demo", label: "Clear the site data and reload", group: "Quick tools" },
      { id: "localhost", kind: "demo", label: "Open localhost:3000", group: "Links" },
      { id: "daily", kind: "demo", label: "Open the space: Daily check-in", group: "Spaces" },
      { id: "utm", kind: "demo", label: "Build a UTM link", group: "UTM" },
    ],
  },
  workbench: {
    title: "A workbench for what you look at all day",
    intro:
      "The palette opens a page with three tabs, so you can read JSON, call an API or watch your dev server without leaving the browser.",
    tabsLabel: "The three tools of the workbench",
    tabs: [
      {
        id: "json",
        name: "JSON viewer",
        title: "Read any JSON as a tree",
        text: "Paste, drop or open a file and explore it as a collapsible tree.",
        points: [
          "Search keys and values.",
          "Copy the path of any node, like `$.users[0].name`, or its value.",
          "Format or minify. Invalid JSON shows the line and the column.",
        ],
      },
      {
        id: "api",
        name: "API client",
        title: "Call an API without leaving the browser",
        text: "Pick a method, add headers and a body, and press Send (`Ctrl+Enter`). You get the status, time, size, headers and formatted body.",
        points: [
          "Save requests and use variables like `{{baseUrl}}` or `{{token}}`.",
          "Copy as cURL, and export or import your saved requests.",
          "No cookies, and responses are never saved.",
        ],
      },
      {
        id: "inspector",
        name: "Request inspector",
        title: "See what your dev server receives",
        text: "Start a reverse proxy in front of your local server. Every request shows up in a list with its method, path, status, time, headers and bodies.",
        points: [
          "Filter the list, copy a request as cURL or send it again.",
          "Needs a small helper written in Rust that you install yourself.",
          "Plain http and servers on your own computer only.",
        ],
      },
    ],
  },
  around: {
    title: "And around the palette",
    items: [
      {
        name: "Spaces",
        text: "A saved set of URLs that opens as one named tab group, with templates and quick notes.",
      },
      {
        name: "Stacks",
        text: "Switch on Front end, Back end, Astro, Laravel, Node and TypeScript, DevOps, Security or Git to add their docs, commands and tools to the palette.",
      },
      {
        name: "Your own commands",
        text: "Add the links you open every day and the texts you paste all the time.",
      },
      {
        name: "UTM link builder",
        text: "Starts from your current tab and remembers your last source, medium and campaign.",
      },
      {
        name: "Quick tools",
        text: "Copy the tab as a Markdown link, close duplicates, clear site data, take a screenshot or resize the window.",
      },
      {
        name: "Developer, DevOps and security tools",
        text: "Base64, URL encoding, JWT, UUIDs, timestamps, secrets and SHA-256. They run on your machine.",
      },
    ],
  },
  shots: {
    title: "In the side panel",
    text: "The palette, the stacks and the spaces. It follows the theme of your system and speaks English or Spanish.",
    alts: ["Skiff command palette", "Skiff stacks", "Skiff spaces"],
  },
  install: {
    title: "How to install it",
    intro:
      "Skiff is not in the Chrome Web Store yet, so you install it by hand. Download the ZIP of the latest release and unzip it. You need a Chromium browser, version 114 or newer.",
    download: "Download the ZIP",
    sourceTitle: "Or build it from source",
    sourceIntro: "You need Node.js 20 or newer.",
    codeLabel: "Commands to build Skiff",
    copy: "Copy",
    copied: "Copied",
    stepsIntro: "Then, in your browser:",
    steps: [
      "Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).",
      "Turn on **Developer mode**.",
      "Click **Load unpacked** and choose the unzipped folder, or the `dist` folder if you built it.",
      "Click the Skiff icon, or press `Ctrl+Shift+K`.",
    ],
    shortcut: "If the shortcut does nothing, another extension may be using it. Change it in `chrome://extensions/shortcuts`.",
    helperTitle: "The helper is optional",
    helperText:
      "Only the request inspector needs it, and for now it is tested on Windows only. It is built from the repository, so you also need to clone it and have [Rust](https://rustup.rs). The Inspector tab shows the exact install command. More in the [helper README](https://github.com/davidbc01/skiffbrowser/blob/master/helper/README.md).",
  },
  privacy: {
    title: "What it does with your data",
    text: "The extension has no server and no analytics, and it makes no network requests by itself. Your spaces, stacks and saved requests stay in your browser. The API client sends only the request you write, when you press Send.",
    link: "Read the privacy policy",
  },
  roadmap: {
    title: "Where it is going",
    intro: "Skiff grows step by step. Each step is a version in the changelog.",
    done: [
      "Side panel, command palette and spaces with import and export",
      "Stacks, your own commands and quick tools",
      "Tools for developers, DevOps and security",
      "UTM link builder and quick notes for each space",
      "JSON viewer and API client in their own page",
      "Rust helper and request inspector",
      "English, Spanish, and light and dark themes",
    ],
    next: "A patched Chromium build, optional and at the very end",
    doneLabel: "Done",
    nextLabel: "Next",
  },
  footer: {
    license: "Skiff is open source, under the MIT license.",
    links: {
      github: "GitHub",
      issues: "Report a problem",
      changelog: "Changelog",
      privacy: "Privacy policy",
    },
    credit: "Conceived and developed by [davidbc01](https://davidbc01.com/)",
  },
  policy: {
    title: "Privacy policy",
    updated: "Last updated: 17 December 2026",
    back: "Back to the home page",
    sections: [
      {
        h: "The short version",
        p: [
          "The Skiff extension does not collect, send or sell your personal data. It has no server, no accounts, no ads and no analytics, and it makes no network requests by itself.",
          "This website, which is separate from the extension, counts visits with Vercel Web Analytics, without cookies. The last section before the permissions explains how.",
        ],
      },
      {
        h: "What Skiff keeps on your computer",
        p: ["Skiff stores these things in your browser, without encryption:"],
        list: [
          "your spaces and their notes",
          "the stacks you switched on",
          "your own commands",
          "your last UTM values",
          "the requests and variables you choose to save in the API client",
        ],
        p2: [
          "This data never leaves your browser. Do not keep secrets of real accounts in saved requests or variables: use test tokens. You can delete the data by removing the items inside Skiff, or by uninstalling the extension.",
        ],
      },
      {
        h: "What Skiff does not keep",
        p: [
          "The responses of the API client, the JSON you open in the viewer, and the requests and responses of the inspector are never saved or sent anywhere else. The inspector keeps them in the memory of its tab only, and they are gone when you close it.",
        ],
      },
      {
        h: "The requests you send",
        p: [
          "The API client sends only the request you write, when you press Send, to the address you choose and without cookies. The browser asks for your permission one host at a time. The server that receives the request is not part of Skiff, so its own privacy policy applies.",
        ],
      },
      {
        h: "Checks on other services",
        p: [
          "Some commands open Security Headers, SSL Labs, Observatory, VirusTotal, PageSpeed, DNS Checker or the Wayback Machine in a new tab, with the address of the site you are on. They only run when you choose them. The page you open belongs to that service, so its own privacy policy applies.",
        ],
      },
      {
        h: "The helper",
        p: [
          "The request inspector needs a small program that you install yourself. It runs on your computer, and only the Skiff extension with the id you installed it for can start it. Its proxy listens only on your own computer (127.0.0.1) and only forwards to addresses of your own computer. It sends nothing anywhere else.",
        ],
      },
    ],
    site: {
      h: "This website",
      p: [
        "This website counts visits with Vercel Web Analytics, to know which pages are read. It does not use cookies and it does not follow you across other sites. Visitors are told apart only by a hash made from the request, and that hash is discarded after 24 hours.",
        "For each page view it can store the address of the page, the referrer, the country and region, the operating system, the browser and the type of device. Only aggregated figures are used. Nothing of this reaches the extension, and the extension sends nothing to the website.",
        "The site is hosted on Vercel, which receives your request when you open a page. The fonts are served by this site itself, and the demo palette runs in your browser and sends nothing. If you choose a language or a theme with the buttons, the site remembers it in your browser, and that choice is never sent anywhere. The links to GitHub lead to a service with its own privacy policy.",
      ],
    },
    permissions: {
      h: "Why each permission is needed",
      head: ["Permission", "Why it is needed"],
      rows: [
        ["sidePanel", "Shows the palette in the browser side panel."],
        ["tabs", "Opens, duplicates, closes and reads the tabs used by commands, spaces and the UTM builder."],
        ["tabGroups", "Opens a space as a named tab group."],
        ["storage", "Saves your spaces, stacks, own commands, saved requests, variables and last UTM values in your browser."],
        [
          "clipboardRead, clipboardWrite",
          "Copy URLs, links and generated values, transform the text of the clipboard, and start the JSON viewer with the JSON you have copied.",
        ],
        ["browsingData", "Clears the cookies and storage of the current site. It only runs when you pick that command."],
        [
          "nativeMessaging",
          "Talks to the Skiff helper, a program you install yourself. Nothing happens until you install it and start the proxy from the Inspector tab.",
        ],
        [
          "Optional: other sites",
          "Asked for only when a feature needs it: all sites the first time you take a screenshot, and one host at a time the first time you call it from the API client.",
        ],
      ],
    },
    last: {
      h: "Changes and questions",
      p: [
        "If this policy changes, the date at the top changes too, and the change appears in the [changelog](https://github.com/davidbc01/skiffbrowser/blob/master/CHANGELOG.md) of the project. Skiff is open source, so you can read exactly what it does in the [repository](https://github.com/davidbc01/skiffbrowser). If you have a question, [open an issue](https://github.com/davidbc01/skiffbrowser/issues).",
      ],
    },
  },
};

export type Dict = typeof en;
