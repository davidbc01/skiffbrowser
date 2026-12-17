// Saved requests, variables and "copy as cURL" for the API client.
// The pure parts have no access to the page, so they are easy to test. Only load and save touch the browser storage.

import { hasBody, type HeaderRow } from "./api";

export type SavedRequest = {
  id: string;
  name: string;
  method: string;
  url: string;
  headers: HeaderRow[];
  body: string;
};

export type VariableRow = { name: string; value: string };

// The most requests that can be kept, so the storage never grows without limit
export const MAX_SAVED = 100;

const SAVED_KEY = "apiSaved";
const VARIABLES_KEY = "apiVariables";

/* ---------- Variables ---------- */

const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const PLACEHOLDER = /\{\{\s*([A-Za-z_][A-Za-z0-9_.-]*)\s*\}\}/g;

export type VariableProblem = { kind: "name" | "duplicate"; name: string };

// Empty rows are skipped. If a row is not valid, `problem` says which one.
export function cleanVariables(rows: VariableRow[]): {
  values: Map<string, string>;
  problem?: VariableProblem;
} {
  const values = new Map<string, string>();
  for (const row of rows) {
    const name = row.name.trim();
    if (!name && !row.value) continue;
    if (!VARIABLE_NAME.test(name)) return { values, problem: { kind: "name", name } };
    if (values.has(name)) return { values, problem: { kind: "duplicate", name } };
    values.set(name, row.value);
  }
  return { values };
}

// Replaces every {{name}} with its value. What a value contains is never replaced again.
// `missing` lists the names that have no value, once each, and those are left as they were.
export function substitute(
  text: string,
  values: Map<string, string>,
): { text: string; missing: string[] } {
  const missing: string[] = [];
  const result = text.replace(PLACEHOLDER, (whole, name: string) => {
    const value = values.get(name);
    if (value === undefined) {
      if (!missing.includes(name)) missing.push(name);
      return whole;
    }
    return value;
  });
  return { text: result, missing };
}

/* ---------- Copy as cURL ---------- */

const quote = (text: string): string => `'${text.replace(/'/g, "'\\''")}'`;

export type CurlRequest = {
  method: string;
  url: string;
  headers: [string, string][];
  body?: string;
};

// A curl command (bash style) that sends the same request
export function toCurl(request: CurlRequest): string {
  const parts = ["curl"];
  if (request.method === "HEAD") parts.push("--head");
  else if (request.method !== "GET") parts.push("-X", request.method);
  parts.push(quote(request.url));
  for (const [name, value] of request.headers) parts.push("-H", quote(`${name}: ${value}`));
  if (request.body && hasBody(request.method)) parts.push("--data-raw", quote(request.body));
  return parts.join(" ");
}

/* ---------- Saved requests ---------- */

// Adds the request, or replaces the one that has the same name (upper and lower case are the same).
// Returns null when the list is full.
export function saveRequest(list: SavedRequest[], request: SavedRequest): SavedRequest[] | null {
  const same = (item: SavedRequest) => item.name.toLowerCase() === request.name.toLowerCase();
  const index = list.findIndex(same);
  if (index >= 0) {
    const next = [...list];
    next[index] = { ...request, id: list[index].id };
    return next;
  }
  return list.length >= MAX_SAVED ? null : [...list, request];
}

export const removeRequest = (list: SavedRequest[], id: string): SavedRequest[] =>
  list.filter((item) => item.id !== id);

const isText = (value: unknown): value is string => typeof value === "string";

// What comes out of the storage is not trusted: anything that does not look right is dropped
export function parseSaved(data: unknown): SavedRequest[] {
  if (!Array.isArray(data)) return [];
  const result: SavedRequest[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (!isText(row.id) || !isText(row.name) || !row.name.trim()) continue;
    if (!isText(row.method) || !isText(row.url) || !isText(row.body)) continue;
    if (!Array.isArray(row.headers)) continue;
    const headers: HeaderRow[] = [];
    for (const header of row.headers) {
      const h = header as Record<string, unknown> | null;
      if (h && isText(h.name) && isText(h.value)) headers.push({ name: h.name, value: h.value });
    }
    result.push({ id: row.id, name: row.name, method: row.method, url: row.url, headers, body: row.body });
    if (result.length >= MAX_SAVED) break;
  }
  return result;
}

export const newId = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/* ---------- Storage ---------- */

export async function loadSaved(): Promise<SavedRequest[]> {
  const data = await chrome.storage.local.get(SAVED_KEY);
  return parseSaved(data[SAVED_KEY]);
}

export async function storeSaved(list: SavedRequest[]): Promise<void> {
  await chrome.storage.local.set({ [SAVED_KEY]: list });
}

export async function loadVariables(): Promise<VariableRow[]> {
  const data = await chrome.storage.local.get(VARIABLES_KEY);
  const list: unknown = data[VARIABLES_KEY];
  if (!Array.isArray(list)) return [];
  const rows: VariableRow[] = [];
  for (const item of list) {
    const row = item as Record<string, unknown> | null;
    if (row && isText(row.name) && isText(row.value)) rows.push({ name: row.name, value: row.value });
  }
  return rows;
}

export async function storeVariables(rows: VariableRow[]): Promise<void> {
  await chrome.storage.local.set({ [VARIABLES_KEY]: rows });
}
