import { t } from "./i18n";
import { loadSpaces, openSpace } from "./spaces";
import {
  activeTab,
  clearSiteData,
  copyMarkdownLink,
  formatClipboardJson,
  maximizeWindow,
  minifyClipboardJson,
  resizeWindow,
  saveScreenshot,
} from "./tools";

export type Command = {
  id: string;
  title: string;
  run: () => Promise<void>;
};

async function openTab(url: string): Promise<void> {
  await chrome.tabs.create({ url });
}

const baseCommands: Command[] = [
  {
    id: "open-localhost-3000",
    title: t("cmdOpenLocalhost3000"),
    run: () => openTab("http://localhost:3000"),
  },
  {
    id: "open-localhost-5173",
    title: t("cmdOpenLocalhost5173"),
    run: () => openTab("http://localhost:5173"),
  },
  {
    id: "open-github",
    title: t("cmdOpenGithub"),
    run: () => openTab("https://github.com"),
  },
  {
    id: "copy-url",
    title: t("cmdCopyUrl"),
    run: async () => {
      const tab = await activeTab();
      if (!tab.url) throw new Error(t("errTabNoUrl"));
      await navigator.clipboard.writeText(tab.url);
    },
  },
  {
    id: "copy-markdown-link",
    title: t("cmdCopyMarkdownLink"),
    run: copyMarkdownLink,
  },
  {
    id: "duplicate-tab",
    title: t("cmdDuplicateTab"),
    run: async () => {
      const tab = await activeTab();
      if (tab.id === undefined) throw new Error(t("errTabNoId"));
      await chrome.tabs.duplicate(tab.id);
    },
  },
  {
    id: "clear-site-data",
    title: t("cmdClearSiteData"),
    run: clearSiteData,
  },
  {
    id: "screenshot",
    title: t("cmdScreenshot"),
    run: saveScreenshot,
  },
  {
    id: "resize-mobile",
    title: t("cmdResizeMobile"),
    run: () => resizeWindow(500, 900),
  },
  {
    id: "resize-tablet",
    title: t("cmdResizeTablet"),
    run: () => resizeWindow(820, 1180),
  },
  {
    id: "resize-laptop",
    title: t("cmdResizeLaptop"),
    run: () => resizeWindow(1280, 800),
  },
  {
    id: "maximize-window",
    title: t("cmdMaximizeWindow"),
    run: maximizeWindow,
  },
  {
    id: "format-json",
    title: t("cmdFormatJson"),
    run: formatClipboardJson,
  },
  {
    id: "minify-json",
    title: t("cmdMinifyJson"),
    run: minifyClipboardJson,
  },
];

// Space commands are generated from what is stored
export async function getCommands(): Promise<Command[]> {
  const spaces = await loadSpaces();
  const spaceCommands: Command[] = spaces.map((space) => ({
    id: `space-${space.id}`,
    title: t("cmdOpenSpace", space.name),
    run: () => openSpace(space),
  }));
  return [...spaceCommands, ...baseCommands];
}