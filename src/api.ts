// Pure helpers for the API client: addresses, headers and how a response is shown.
// Nothing here touches the page or the network, so it is easy to test.

import { parseJson } from "./json";

export const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as const;
export type Method = (typeof METHODS)[number];

// GET and HEAD requests cannot carry a body
export const hasBody = (method: string): boolean => method !== "GET" && method !== "HEAD";

const LOCAL_HOST = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;

// Turns what the user typed into an address. Without a scheme, local addresses use http and the rest https.
// Returns null when it is not a usable http or https address.
export function parseUrl(input: string): URL | null {
  const text = input.trim();
  if (!text) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  const full = hasScheme ? text : `${LOCAL_HOST.test(text) ? "http" : "https"}://${text}`;
  try {
    const url = new URL(full);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

// The permission Skiff asks for: every port of that host. Nothing else is requested.
export const originPattern = (url: URL): string => `${url.protocol}//${url.hostname}/*`;

export type HeaderRow = { name: string; value: string };

const HEADER_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

// Empty rows are skipped. If a row is not valid, `invalid` holds what to show to the user.
export function cleanHeaders(rows: HeaderRow[]): { headers: [string, string][]; invalid?: string } {
  const headers: [string, string][] = [];
  for (const row of rows) {
    const name = row.name.trim();
    const value = row.value.trim();
    if (!name && !value) continue;
    if (!HEADER_NAME.test(name) || /[\r\n]/.test(value)) return { headers, invalid: name || value };
    headers.push([name, value]);
  }
  return { headers, invalid: undefined };
}

// A body that is JSON gets a JSON content type unless the user already chose one
export function withDefaultContentType(
  headers: [string, string][],
  method: string,
  body: string,
): [string, string][] {
  const hasType = headers.some(([name]) => name.toLowerCase() === "content-type");
  if (hasType || !hasBody(method) || !body.trim() || !parseJson(body).ok) return headers;
  return [...headers, ["Content-Type", "application/json"]];
}

export type StatusKind = "ok" | "redirect" | "client" | "server" | "other";

export function statusKind(status: number): StatusKind {
  if (status >= 200 && status < 300) return "ok";
  if (status >= 300 && status < 400) return "redirect";
  if (status >= 400 && status < 500) return "client";
  if (status >= 500 && status < 600) return "server";
  return "other";
}

export function formatDuration(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
}

// Whether the body of a response can be shown as text. A response with no type counts as text.
export function isTextual(contentType: string): boolean {
  const type = contentType.split(";")[0].trim().toLowerCase();
  if (!type) return true;
  return (
    type.startsWith("text/") ||
    ["json", "xml", "javascript", "ecmascript", "yaml", "x-www-form-urlencoded", "graphql"].some(
      (word) => type.includes(word),
    )
  );
}

export const mediaType = (contentType: string): string => contentType.split(";")[0].trim().toLowerCase();

// The text of a response for the screen: JSON is formatted, anything else is left as it is
export function prettyBody(text: string, contentType: string): { text: string; json: boolean } {
  const trimmed = text.trim();
  const looksJson = contentType.toLowerCase().includes("json") || /^[[{]/.test(trimmed);
  if (trimmed && looksJson) {
    const result = parseJson(text);
    if (result.ok) return { text: JSON.stringify(result.value, null, 2), json: true };
  }
  return { text, json: false };
}

// The most characters of a body that are drawn on the page
export const MAX_SHOWN = 500_000;

export function clip(text: string, max = MAX_SHOWN): { text: string; clipped: boolean } {
  return text.length > max ? { text: text.slice(0, max), clipped: true } : { text, clipped: false };
}