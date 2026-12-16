import { t } from "./i18n";

export type Space = {
  id: string;
  name: string;
  urls: string[];
};

// Export file format (no ids: they are generated on import)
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

// Adds the protocol if missing: http for localhost, https for everything else
export function normalizeUrl(raw: string): string {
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

// Opens every URL of the space in tabs grouped under the space name
export async function openSpace(space: Space): Promise<void> {
  if (space.urls.length === 0) throw new Error(t("errSpaceNoUrls"));

  const tabIds: number[] = [];
  for (const url of space.urls) {
    const tab = await chrome.tabs.create({ url, active: false });
    if (tab.id !== undefined) tabIds.push(tab.id);
  }

  // chrome.tabs.group needs at least one id, and the types enforce it
  const [first, ...rest] = tabIds;
  if (first === undefined) throw new Error(t("errNoTabOpened"));

  const groupId = await chrome.tabs.group({ tabIds: [first, ...rest] });
  await chrome.tabGroups.update(groupId, { title: space.name, collapsed: false });
  await chrome.tabs.update(first, { active: true });
}

/* ---------- Import and export ---------- */

export function buildExport(spaces: Space[]): string {
  const data: ExportFile = {
    app: "skiff",
    version: 1,
    spaces: spaces.map(({ name, urls }) => ({ name, urls })),
  };
  return JSON.stringify(data, null, 2);
}

// Validates the text of an import file and returns the spaces it contains
export function parseImport(text: string): { name: string; urls: string[] }[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(t("errInvalidJson"));
  }

  const list = (data as { spaces?: unknown } | null)?.spaces;
  if (!Array.isArray(list)) throw new Error(t("errNoSpacesList"));

  return list.map((item, index) => {
    const { name, urls } = (item ?? {}) as { name?: unknown; urls?: unknown };
    const valid =
      typeof name === "string" &&
      name.trim() !== "" &&
      Array.isArray(urls) &&
      urls.every((url) => typeof url === "string");
    if (!valid) throw new Error(t("errInvalidSpace", index + 1));

    return {
      name: (name as string).trim(),
      urls: (urls as string[])
        .map((url) => url.trim())
        .filter(Boolean)
        .map(normalizeUrl),
    };
  });
}

// Merges imported spaces into the existing ones: same name (case-insensitive) = its URLs are updated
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