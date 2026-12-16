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
  if (!tab) throw new Error("No hay pestaña activa");
  return tab;
}

const baseCommands: Command[] = [
  {
    id: "open-localhost-3000",
    title: "Abrir localhost:3000",
    run: () => openTab("http://localhost:3000"),
  },
  {
    id: "open-localhost-5173",
    title: "Abrir localhost:5173 (Vite)",
    run: () => openTab("http://localhost:5173"),
  },
  {
    id: "open-github",
    title: "Abrir GitHub",
    run: () => openTab("https://github.com"),
  },
  {
    id: "copy-url",
    title: "Copiar URL de la pestaña actual",
    run: async () => {
      const tab = await activeTab();
      if (!tab.url) throw new Error("La pestaña no tiene URL");
      await navigator.clipboard.writeText(tab.url);
    },
  },
  {
    id: "duplicate-tab",
    title: "Duplicar pestaña actual",
    run: async () => {
      const tab = await activeTab();
      if (tab.id === undefined) throw new Error("Pestaña sin id");
      await chrome.tabs.duplicate(tab.id);
    },
  },
];

// Los comandos de espacios se generan a partir de lo guardado
export async function getCommands(): Promise<Command[]> {
  const spaces = await loadSpaces();
  const spaceCommands: Command[] = spaces.map((space) => ({
    id: `space-${space.id}`,
    title: `Abrir espacio: ${space.name}`,
    run: () => openSpace(space),
  }));
  return [...spaceCommands, ...baseCommands];
}