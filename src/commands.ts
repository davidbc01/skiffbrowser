import { profiles } from "./catalog";
import { tools } from "./devtools";
import { t } from "./i18n";
import type { IconName } from "./icons";
import { copyText, loadActiveProfiles, loadCustomCommands, openLink } from "./profiles";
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
  // Small label shown at the end of the row (the name of the stack the command comes from)
  badge?: string;
  // Commands of stacks that are switched off: hidden until the user searches
  inactive?: boolean;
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
  {
    id: "open-json-viewer",
    title: t("cmdOpenJsonViewer"),
    icon: "braces",
    // The page starts with the clipboard if it holds JSON
    run: () => openTab(chrome.runtime.getURL("workbench.html#clipboard")),
  },
  {
    id: "open-api-client",
    title: t("cmdOpenApiClient"),
    icon: "server",
    run: () => openTab(chrome.runtime.getURL("workbench.html#api")),
  },
  {
    id: "open-inspector",
    title: t("cmdOpenInspector"),
    icon: "compass",
    run: () => openTab(chrome.runtime.getURL("workbench.html#inspector")),
  },
  tools.tabTitle,
  tools.tabsMarkdown,
  tools.closeDuplicates,
];

// Commands of every built-in stack. Those of stacks that are switched off are marked as inactive
function profileCommands(activeIds: string[]): Command[] {
  return profiles.flatMap((profile) => {
    const badge = t(profile.nameKey);
    const inactive = !activeIds.includes(profile.id);

    const links: Command[] = profile.links.map((link) => ({
      id: `${profile.id}-link-${link.name}`,
      title: t("cmdOpenSite", link.name),
      icon: link.icon ?? "book",
      run: () => openLink(link.url),
      badge,
      inactive,
    }));

    const snippets: Command[] = profile.snippets.map((text) => ({
      id: `${profile.id}-snippet-${text}`,
      title: t("cmdCopySnippet", text),
      icon: "terminal",
      run: () => copyText(text),
      badge,
      inactive,
    }));

    const profileTools: Command[] = (profile.tools ?? []).map((tool) => ({
      id: `${profile.id}-tool-${tool.id}`,
      title: tool.title,
      icon: tool.icon,
      run: tool.run,
      badge,
      inactive,
    }));

    return [...profileTools, ...links, ...snippets];
  });
}

// Order: spaces, own commands, general commands, active stacks, and finally the inactive stacks
export async function getCommands(): Promise<Command[]> {
  const [spaces, custom, activeIds] = await Promise.all([
    loadSpaces(),
    loadCustomCommands(),
    loadActiveProfiles(),
  ]);

  // Opening a space, and copying its notes when it has any
  const spaceCommands: Command[] = spaces.flatMap((space) => {
    const open: Command = {
      id: `space-${space.id}`,
      title: t("cmdOpenSpace", space.name),
      icon: "anchor",
      run: () => openSpace(space),
    };
    const notes = space.notes;
    if (!notes) return [open];
    return [
      open,
      {
        id: `space-notes-${space.id}`,
        title: t("cmdCopySpaceNotes", space.name),
        icon: "copy",
        run: () => copyText(notes),
      },
    ];
  });

  const customCommands: Command[] = custom.map((item) => ({
    id: `custom-${item.id}`,
    title: item.title,
    icon: item.kind === "link" ? "link" : "terminal",
    run: () => (item.kind === "link" ? openLink(item.value) : copyText(item.value)),
  }));

  const stackCommands = profileCommands(activeIds);

  return [
    ...spaceCommands,
    ...customCommands,
    ...baseCommands,
    ...stackCommands.filter((c) => !c.inactive),
    ...stackCommands.filter((c) => c.inactive),
  ];
}