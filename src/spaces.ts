export type Space = {
  id: string;
  name: string;
  urls: string[];
};

// Formato del archivo de exportación (sin ids, que se generan al importar)
export type ExportFile = {
  app: "skiff";
  version: 1;
  spaces: { name: string; urls: string[] }[];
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

/* ---------- Importar y exportar ---------- */

export function buildExport(spaces: Space[]): string {
  const data: ExportFile = {
    app: "skiff",
    version: 1,
    spaces: spaces.map(({ name, urls }) => ({ name, urls })),
  };
  return JSON.stringify(data, null, 2);
}

// Valida el texto de un archivo de importación y devuelve los espacios que contiene
export function parseImport(text: string): { name: string; urls: string[] }[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("El archivo no es un JSON válido");
  }

  const list = (data as { spaces?: unknown } | null)?.spaces;
  if (!Array.isArray(list)) throw new Error("El archivo no tiene la lista de espacios");

  return list.map((item, index) => {
    const { name, urls } = (item ?? {}) as { name?: unknown; urls?: unknown };
    const valid =
      typeof name === "string" &&
      name.trim() !== "" &&
      Array.isArray(urls) &&
      urls.every((url) => typeof url === "string");
    if (!valid) throw new Error(`El espacio número ${index + 1} no es válido`);

    return {
      name: (name as string).trim(),
      urls: (urls as string[])
        .map((url) => url.trim())
        .filter(Boolean)
        .map(normalizeUrl),
    };
  });
}

// Mezcla lo importado con lo existente: mismo nombre (sin mayúsculas) = se actualizan sus URLs
export function mergeSpaces(
  current: Space[],
  incoming: { name: string; urls: string[] }[],
): { spaces: Space[]; added: number; updated: number } {
  const spaces = [...current];
  let added = 0;
  let updated = 0;

  for (const item of incoming) {
    const index = spaces.findIndex((s) => s.name.toLowerCase() === item.name.toLowerCase());
    if (index >= 0) {
      spaces[index] = { ...spaces[index], urls: item.urls };
      updated++;
    } else {
      spaces.push({ id: crypto.randomUUID(), name: item.name, urls: item.urls });
      added++;
    }
  }

  return { spaces, added, updated };
}