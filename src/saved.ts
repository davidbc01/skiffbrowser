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

// A request as it is written in the storage or in an export file. Anything that does not look right gives null.
function readRequest(item: unknown): Omit<SavedRequest, "id"> | null {
  if (!item || typeof item !== "object") return null;
  const row = item as Record<string, unknown>;
  if (!isText(row.name) || !row.name.trim()) return null;
  if (!isText(row.method) || !isText(row.url) || !isText(row.body)) return null;
  if (!Array.isArray(row.headers)) return null;
  const headers: HeaderRow[] = [];
  for (const header of row.headers) {
    const h = header as Record<string, unknown> | null;
    if (h && isText(h.name) && isText(h.value)) headers.push({ name: h.name, value: h.value });
  }
  return { name: row.name, method: row.method, url: row.url, headers, body: row.body };
}

// What comes out of the storage is not trusted: anything that does not look right is dropped
export function parseSaved(data: unknown): SavedRequest[] {
  if (!Array.isArray(data)) return [];
  const result: SavedRequest[] = [];
  for (const item of data) {
    const request = readRequest(item);
    const id = (item as Record<string, unknown> | null)?.id;
    if (!request || !isText(id)) continue;
    result.push({ id, ...request });
    if (result.length >= MAX_SAVED) break;
  }
  return result;
}

// The list as it is shown: by name, ignoring case and accents, with numbers in their natural order
export const sortByName = (list: SavedRequest[]): SavedRequest[] =>
  [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));

/* ---------- Export and import ---------- */

// The file holds the saved requests and the variables WITH their values, so it can hold tokens
export function buildApiExport(requests: SavedRequest[], variables: VariableRow[]): string {
  return JSON.stringify(
    {
      app: "skiff",
      kind: "api",
      version: 1,
      requests: sortByName(requests).map(({ name, method, url, headers, body }) => ({
        name,
        method,
        url,
        headers,
        body,
      })),
      variables: variables
        .filter((row) => row.name.trim())
        .map((row) => ({ name: row.name.trim(), value: row.value })),
    },
    null,
    2,
  );
}

// Reads an export file. Returns null if it is not one. Requests and variables that are not valid are left out.
export function parseApiExport(
  text: string,
): { requests: Omit<SavedRequest, "id">[]; variables: VariableRow[] } | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const file = data as Record<string, unknown>;
  if (file.app !== "skiff" || file.kind !== "api") return null;
  if (!Array.isArray(file.requests) && !Array.isArray(file.variables)) return null;

  const requests: Omit<SavedRequest, "id">[] = [];
  for (const item of Array.isArray(file.requests) ? file.requests : []) {
    const request = readRequest(item);
    if (request) requests.push(request);
  }

  const variables = new Map<string, string>();
  for (const item of Array.isArray(file.variables) ? file.variables : []) {
    const row = item as Record<string, unknown> | null;
    if (!row || !isText(row.name) || !isText(row.value)) continue;
    const name = row.name.trim();
    if (VARIABLE_NAME.test(name)) variables.set(name, row.value);
  }
  return { requests, variables: [...variables].map(([name, value]) => ({ name, value })) };
}

// Adds the requests of a file to the list. The same name replaces the request, and what does not fit is counted.
export function mergeRequests(
  list: SavedRequest[],
  incoming: Omit<SavedRequest, "id">[],
): { list: SavedRequest[]; added: number; updated: number; skipped: number } {
  let next = list;
  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const item of incoming) {
    const exists = next.some((other) => other.name.toLowerCase() === item.name.toLowerCase());
    const result = saveRequest(next, { ...item, id: newId() });
    if (!result) skipped++;
    else {
      next = result;
      if (exists) updated++;
      else added++;
    }
  }
  return { list: next, added, updated, skipped };
}

// Adds the variables of a file to the ones on the page. The same name takes the value of the file.
export function mergeVariables(current: VariableRow[], incoming: VariableRow[]): VariableRow[] {
  const rows = current
    .filter((row) => row.name.trim())
    .map((row) => ({ name: row.name.trim(), value: row.value }));
  for (const item of incoming) {
    const index = rows.findIndex((row) => row.name === item.name);
    if (index >= 0) rows[index] = item;
    else rows.push(item);
  }
  return rows;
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
