export type Space = {
  id: string;
  name: string;
  urls: string[];
};

const STORAGE_KEY = "spaces";

export async function loadSpaces(): Promise<Space[]> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return (data[STORAGE_KEY] as Space[] | undefined) ?? [];
}

export async function saveSpaces(spaces: Space[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: spaces });
}

// Añade el protocolo si falta: http para localhost, https para el resto
function normalizeUrl(raw: string): string {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return raw;
  if (/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(raw)) return `http://${raw}`;
  return `https://${raw}`;
}

export function parseUrls(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(normalizeUrl);
}

// Abre todas las URLs del espacio en pestañas agrupadas con el nombre del espacio
export async function openSpace(space: Space): Promise<void> {
  if (space.urls.length === 0) throw new Error("El espacio no tiene URLs");

  const tabIds: number[] = [];
  for (const url of space.urls) {
    const tab = await chrome.tabs.create({ url, active: false });
    if (tab.id !== undefined) tabIds.push(tab.id);
  }

  // chrome.tabs.group exige al menos un id, y los tipos lo piden así
  const [first, ...rest] = tabIds;
  if (first === undefined) throw new Error("No se pudo abrir ninguna pestaña");

  const groupId = await chrome.tabs.group({ tabIds: [first, ...rest] });
  await chrome.tabGroups.update(groupId, { title: space.name, collapsed: false });
  await chrome.tabs.update(first, { active: true });
}