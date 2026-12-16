import { t } from "./i18n";

export async function activeTab(): Promise<chrome.tabs.Tab> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) throw new Error(t("errNoActiveTab"));
  return tab;
}

/* ---------- Window ---------- */

export async function resizeWindow(width: number, height: number): Promise<void> {
  const tab = await activeTab();
  await chrome.windows.update(tab.windowId, { state: "normal", width, height });
}

export async function maximizeWindow(): Promise<void> {
  const tab = await activeTab();
  await chrome.windows.update(tab.windowId, { state: "maximized" });
}

/* ---------- Site data ---------- */

// Clears cookies, storage and cache of the current site, then reloads the tab
export async function clearSiteData(): Promise<void> {
  const tab = await activeTab();
  if (!tab.url || !/^https?:/i.test(tab.url) || tab.id === undefined) {
    throw new Error(t("errCannotClearData"));
  }

  await chrome.browsingData.remove(
    { origins: [new URL(tab.url).origin] },
    {
      cookies: true,
      cache: true,
      cacheStorage: true,
      indexedDB: true,
      localStorage: true,
      serviceWorkers: true,
    },
  );
  await chrome.tabs.reload(tab.id);
}

/* ---------- Sharing ---------- */

export async function copyMarkdownLink(): Promise<void> {
  const tab = await activeTab();
  if (!tab.url) throw new Error(t("errTabNoUrl"));

  const title = (tab.title || tab.url).replace(/([[\]])/g, "\\$1");
  await navigator.clipboard.writeText(`[${title}](${tab.url})`);
}

// Saves a PNG of the visible part of the current tab.
// The host permission is optional: it is only requested the first time this is used.
export async function saveScreenshot(): Promise<void> {
  const granted = await chrome.permissions.request({ origins: ["<all_urls>"] });
  if (!granted) throw new Error(t("errPermissionDenied"));

  const tab = await activeTab();
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `skiff-screenshot-${stamp}.png`;
  link.click();
}

/* ---------- JSON ---------- */

// Reads JSON from the clipboard and writes it back formatted (indent) or minified (no indent)
async function rewriteClipboardJson(indent?: number): Promise<void> {
  const text = await navigator.clipboard.readText();

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(t("errClipboardNotJson"));
  }

  await navigator.clipboard.writeText(JSON.stringify(data, null, indent));
}

export const formatClipboardJson = () => rewriteClipboardJson(2);
export const minifyClipboardJson = () => rewriteClipboardJson();