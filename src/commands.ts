import { t } from "./i18n";
import type { IconName } from "./icons";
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
  icon: IconName;
  run: () => Promise<void>;
};

async function openTab(url: string): Promise<void> {
  await chrome.tabs.create({ url });
}

const baseCommands: Command[] = [
  {
    id: "open-localhost-3000",
    title: t("cmdOpenLocalhost3000"),
    icon: "globe",
    run: () => openTab("http://localhost:3000"),
  },
  {
    id: "open-localhost-5173",
    title: t("cmdOpenLocalhost5173"),
    icon: "globe",
    run: () => openTab("http://localhost:5173"),
  },
  {
    id: "open-github",
    title: t("cmdOpenGithub"),
    icon: "gitBranch",
    run: () => openTab("https://github.com"),
  },
  {
    id: "copy-url",
    title: t("cmdCopyUrl"),
    icon: "link",
    run: async () => {
      const tab = await activeTab();
      if (!tab.url) throw new Error(t("errTabNoUrl"));
      await navigator.clipboard.writeText(tab.url);
    },
  },
  {
    id: "copy-markdown-link",
    title: t("cmdCopyMarkdownLink"),
    icon: "markdown",
    run: copyMarkdownLink,
  },
  {
    id: "duplicate-tab",
    title: t("cmdDuplicateTab"),
    icon: "copy",
    run: async () => {
      const tab = await activeTab();
      if (tab.id === undefined) throw new Error(t("errTabNoId"));
      await chrome.tabs.duplicate(tab.id);
    },
  },
  {
    id: "clear-site-data",
    title: t("cmdClearSiteData"),
    icon: "cookie",
    run: clearSiteData,
  },
  {
    id: "screenshot",
    title: t("cmdScreenshot"),
    icon: "camera",
    run: saveScreenshot,
  },
  {
    id: "resize-mobile",
    title: t("cmdResizeMobile"),
    icon: "smartphone",
    run: () => resizeWindow(500, 900),
  },
  {
    id: "resize-tablet",
    title: t("cmdResizeTablet"),
    icon: "tablet",
    run: () => resizeWindow(820, 1180),
  },
  {
    id: "resize-laptop",
    title: t("cmdResizeLaptop"),
    icon: "laptop",
    run: () => resizeWindow(1280, 800),
  },
  {
    id: "maximize-window",
    title: t("cmdMaximizeWindow"),
    icon: "maximize",
    run: maximizeWindow,
  },
  {
    id: "format-json",
    title: t("cmdFormatJson"),
    icon: "braces",
    run: formatClipboardJson,
  },
  {
    id: "minify-json",
    title: t("cmdMinifyJson"),
    icon: "compress",
    run: minifyClipboardJson,
  },
];

// Space commands are generated from what is stored
export async function getCommands(): Promise<Command[]> {
  const spaces = await loadSpaces();
  const spaceCommands: Command[] = spaces.map((space) => ({
    id: `space-${space.id}`,
    title: t("cmdOpenSpace", space.name),
    icon: "anchor",
    run: () => openSpace(space),
  }));
  return [...spaceCommands, ...baseCommands];
}