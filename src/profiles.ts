import { DEFAULT_ACTIVE_PROFILES } from "./catalog";
import { normalizeUrl } from "./spaces";
import { t } from "./i18n";

const ACTIVE_KEY = "activeProfiles";
const CUSTOM_KEY = "customCommands";

/* ---------- Active profiles ---------- */

export async function loadActiveProfiles(): Promise<string[]> {
  const data = await chrome.storage.local.get(ACTIVE_KEY);
  return (data[ACTIVE_KEY] as string[] | undefined) ?? DEFAULT_ACTIVE_PROFILES;
}

export async function saveActiveProfiles(ids: string[]): Promise<void> {
  await chrome.storage.local.set({ [ACTIVE_KEY]: ids });
}

/* ---------- Custom commands ---------- */

export type CustomCommand = {
  id: string;
  title: string;
  kind: "link" | "snippet";
  value: string;
};

export async function loadCustomCommands(): Promise<CustomCommand[]> {
  const data = await chrome.storage.local.get(CUSTOM_KEY);
  return (data[CUSTOM_KEY] as CustomCommand[] | undefined) ?? [];
}

export async function saveCustomCommands(list: CustomCommand[]): Promise<void> {
  await chrome.storage.local.set({ [CUSTOM_KEY]: list });
}

// Returns a clean URL, or throws if the text can't be one
export function toValidUrl(raw: string): string {
  const url = normalizeUrl(raw.trim());
  try {
    new URL(url);
  } catch {
    throw new Error(t("errInvalidUrl"));
  }
  return url;
}

/* ---------- Running ---------- */

export async function openLink(url: string): Promise<void> {
  await chrome.tabs.create({ url });
}

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}