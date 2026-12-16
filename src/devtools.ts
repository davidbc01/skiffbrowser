// Small local tools: they work on the clipboard, on the tabs or on the site of the active tab.
// Nothing here makes network requests. The site checks only open the page of an outside service
// in a new tab, and only when the user runs them.

import { t } from "./i18n";
import type { IconName } from "./icons";
import { activeTab } from "./tools";

export type Tool = {
  id: string;
  title: string;
  icon: IconName;
  run: () => Promise<void>;
};

/* ---------- Clipboard helpers ---------- */

async function readClipboard(): Promise<string> {
  const text = await navigator.clipboard.readText();
  if (!text.trim()) throw new Error(t("errClipboardEmpty"));
  return text;
}

const writeClipboard = (text: string) => navigator.clipboard.writeText(text);

/* ---------- Encoding ---------- */

function toBase64(text: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Accepts standard Base64 and the URL-safe variant used by JWTs, with or without padding
function fromBase64(text: string): string {
  const clean = text.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  try {
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(t("errInvalidBase64"));
  }
}

async function base64Encode(): Promise<void> {
  await writeClipboard(toBase64(await readClipboard()));
}

async function base64Decode(): Promise<void> {
  await writeClipboard(fromBase64((await readClipboard()).trim()));
}

async function urlEncode(): Promise<void> {
  await writeClipboard(encodeURIComponent(await readClipboard()));
}

async function urlDecode(): Promise<void> {
  try {
    await writeClipboard(decodeURIComponent((await readClipboard()).trim()));
  } catch (error) {
    // readClipboard errors keep their own message; only a malformed escape gets this one
    if (error instanceof URIError) throw new Error(t("errInvalidEncoding"));
    throw error;
  }
}

/* ---------- JWT ---------- */

// Decodes the header and the payload. The signature is NOT checked: this only shows what is inside.
async function decodeJwt(): Promise<void> {
  const token = (await readClipboard()).trim().replace(/^Bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error(t("errInvalidJwt"));

  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(fromBase64(parts[0]));
    payload = JSON.parse(fromBase64(parts[1]));
  } catch {
    throw new Error(t("errInvalidJwt"));
  }

  // exp, iat and nbf are Unix seconds: show them as dates too, because nobody reads them raw
  const dates: Record<string, string> = {};
  for (const claim of ["exp", "iat", "nbf"]) {
    const value = (payload as Record<string, unknown> | null)?.[claim];
    if (typeof value === "number" && Number.isFinite(value)) {
      const date = new Date(value * 1000);
      if (!Number.isNaN(date.getTime())) dates[claim] = date.toISOString();
    }
  }

  const result = Object.keys(dates).length ? { header, payload, dates } : { header, payload };
  await writeClipboard(JSON.stringify(result, null, 2));
}

/* ---------- Random values and hashes ---------- */

// Random number in [0, max) without modulo bias
function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

const PASSWORD_SETS = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghijkmnopqrstuvwxyz",
  "23456789",
  "!@#$%&*-_=+?",
];

// Letters without look-alikes (no O, 0, l, 1, I), digits and symbols, with at least one of each kind
export function generatePassword(length = 24): string {
  const all = PASSWORD_SETS.join("");
  let chars: string[];
  do {
    chars = Array.from({ length }, () => all[randomInt(all.length)]);
  } while (!PASSWORD_SETS.every((set) => chars.some((char) => set.includes(char))));
  return chars.join("");
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

async function copyPassword(): Promise<void> {
  await writeClipboard(generatePassword());
}

async function copySecretHex(): Promise<void> {
  await writeClipboard(toHex(crypto.getRandomValues(new Uint8Array(32))));
}

async function copyUuid(): Promise<void> {
  await writeClipboard(crypto.randomUUID());
}

// The hash is of the clipboard text exactly as it is, line breaks included
async function sha256(): Promise<void> {
  const text = await readClipboard();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  await writeClipboard(toHex(new Uint8Array(digest)));
}

/* ---------- Time ---------- */

// A Unix timestamp (seconds or milliseconds) becomes an ISO date, and a date becomes Unix seconds
async function convertTimestamp(): Promise<void> {
  const text = (await readClipboard()).trim();

  if (/^-?\d{9,13}$/.test(text)) {
    const milliseconds = text.replace("-", "").length >= 12 ? Number(text) : Number(text) * 1000;
    const date = new Date(milliseconds);
    if (Number.isNaN(date.getTime())) throw new Error(t("errNotATimestamp"));
    await writeClipboard(date.toISOString());
    return;
  }

  const parsed = Date.parse(text);
  if (Number.isNaN(parsed)) throw new Error(t("errNotATimestamp"));
  await writeClipboard(String(Math.floor(parsed / 1000)));
}

async function copyTimestampNow(): Promise<void> {
  await writeClipboard(String(Math.floor(Date.now() / 1000)));
}

/* ---------- Tabs ---------- */

async function copyTabTitle(): Promise<void> {
  const tab = await activeTab();
  if (!tab.title) throw new Error(t("errTabNoTitle"));
  await writeClipboard(tab.title);
}

async function copyTabsAsMarkdown(): Promise<void> {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const lines = tabs
    .filter((tab) => tab.url && /^https?:/.test(tab.url))
    .map((tab) => `- [${(tab.title ?? tab.url!).replace(/[[\]]/g, "")}](${tab.url})`);
  if (lines.length === 0) throw new Error(t("errNoWebTabs"));
  await writeClipboard(lines.join("\n"));
}

// Keeps the first tab of every URL in the window and closes the rest
async function closeDuplicateTabs(): Promise<void> {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const seen = new Set<string>();
  const duplicates: number[] = [];

  for (const tab of tabs) {
    if (!tab.url || tab.id === undefined) continue;
    if (seen.has(tab.url)) duplicates.push(tab.id);
    else seen.add(tab.url);
  }

  if (duplicates.length === 0) throw new Error(t("errNoDuplicates"));
  await chrome.tabs.remove(duplicates);
}

/* ---------- Checks on the site of the active tab ---------- */

async function currentSite(): Promise<{ host: string; url: string }> {
  const tab = await activeTab();
  let url: URL;
  try {
    url = new URL(tab.url ?? "");
  } catch {
    throw new Error(t("errNotWebPage"));
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(t("errNotWebPage"));
  return { host: url.hostname, url: url.href };
}

function siteCheck(
  id: string,
  name: string,
  build: (host: string, url: string) => string,
): Tool {
  return {
    id,
    title: t("cmdCheckSite", name),
    icon: "shield",
    run: async () => {
      const site = await currentSite();
      await chrome.tabs.create({ url: build(site.host, site.url) });
    },
  };
}

const encode = encodeURIComponent;

/* ---------- Catalog of tools ---------- */

export const tools = {
  base64Encode: { id: "base64-encode", title: t("toolBase64Encode"), icon: "lock", run: base64Encode },
  base64Decode: { id: "base64-decode", title: t("toolBase64Decode"), icon: "unlock", run: base64Decode },
  urlEncode: { id: "url-encode", title: t("toolUrlEncode"), icon: "link", run: urlEncode },
  urlDecode: { id: "url-decode", title: t("toolUrlDecode"), icon: "link", run: urlDecode },
  jwtDecode: { id: "jwt-decode", title: t("toolJwtDecode"), icon: "key", run: decodeJwt },
  uuid: { id: "uuid", title: t("toolUuid"), icon: "hash", run: copyUuid },
  secretHex: { id: "secret-hex", title: t("toolSecretHex"), icon: "key", run: copySecretHex },
  password: { id: "password", title: t("toolPassword"), icon: "key", run: copyPassword },
  sha256: { id: "sha256", title: t("toolSha256"), icon: "hash", run: sha256 },
  timestampConvert: {
    id: "timestamp-convert",
    title: t("toolTimestampConvert"),
    icon: "clock",
    run: convertTimestamp,
  },
  timestampNow: { id: "timestamp-now", title: t("toolTimestampNow"), icon: "clock", run: copyTimestampNow },
  tabTitle: { id: "tab-title", title: t("toolTabTitle"), icon: "copy", run: copyTabTitle },
  tabsMarkdown: {
    id: "tabs-markdown",
    title: t("toolTabsMarkdown"),
    icon: "markdown",
    run: copyTabsAsMarkdown,
  },
  closeDuplicates: {
    id: "close-duplicates",
    title: t("toolCloseDuplicates"),
    icon: "close",
    run: closeDuplicateTabs,
  },
} satisfies Record<string, Tool>;

export const siteChecks: Tool[] = [
  siteCheck("check-headers", "Security Headers", (_host, url) => `https://securityheaders.com/?q=${encode(url)}&followRedirects=on`),
  siteCheck("check-ssl", "SSL Labs", (host) => `https://www.ssllabs.com/ssltest/analyze.html?d=${encode(host)}`),
  siteCheck("check-observatory", "Observatory", (host) => `https://developer.mozilla.org/en-US/observatory/analyze?host=${encode(host)}`),
  siteCheck("check-virustotal", "VirusTotal", (host) => `https://www.virustotal.com/gui/domain/${encode(host)}`),
  siteCheck("check-pagespeed", "PageSpeed", (_host, url) => `https://pagespeed.web.dev/analysis?url=${encode(url)}`),
  siteCheck("check-dns", "DNS Checker", (host) => `https://dnschecker.org/#A/${encode(host)}`),
  siteCheck("check-wayback", "Wayback", (_host, url) => `https://web.archive.org/web/*/${url}`),
];