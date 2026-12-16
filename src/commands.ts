import { t } from "./i18n";
import { loadSpaces, openSpace } from "./spaces";

export type Command = {
  id: string;
  title: string;
  run: () => Promise<void>;
};

async function openTab(url: string): Promise<void> {
  await chrome.tabs.create({ url });
}

async function activeTab(): Promise<chrome.tabs.Tab> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) throw new Error(t("errNoActiveTab"));
  return tab;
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
    id: "duplicate-tab",
    title: t("cmdDuplicateTab"),
    run: async () => {
      const tab = await activeTab();
      if (tab.id === undefined) throw new Error(t("errTabNoId"));
      await chrome.tabs.duplicate(tab.id);
    },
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