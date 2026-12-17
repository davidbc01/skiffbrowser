// Pure logic of the request inspector: what the helper reports, how it is kept in a list,
// and how it is shown. Nothing here touches the page or the helper, so it is easy to test.

import { prettyBody } from "./api";

export type Headers = [string, string][];

// What the helper sends while the proxy runs
export type RequestEvent = {
  type: "request";
  id: number;
  method: string;
  path: string;
  headers: Headers;
  body: string;
  body_size: number;
  binary: boolean;
  truncated: boolean;
};

export type ResponseEvent = {
  type: "response";
  id: number;
  status: number;
  headers: Headers;
  body: string;
  body_size: number;
  binary: boolean;
  truncated: boolean;
  ms: number;
};

export type FailedEvent = { type: "failed"; id: number; message: string; ms: number };

export type LogEvent = RequestEvent | ResponseEvent | FailedEvent;

// One line of the list: a request and, when it arrives, its answer
export type Entry = {
  id: number;
  method: string;
  path: string;
  requestHeaders: Headers;
  requestBody: string;
  requestSize: number;
  requestBinary: boolean;
  requestTruncated: boolean;
  status?: number;
  responseHeaders: Headers;
  responseBody: string;
  responseSize: number;
  responseBinary: boolean;
  responseTruncated: boolean;
  ms?: number;
  error?: string;
};

// The list keeps the last requests only, so a long session does not fill the memory
export const MAX_ENTRIES = 500;

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isString = (value: unknown): value is string => typeof value === "string";

function isHeaders(value: unknown): value is Headers {
  return (
    Array.isArray(value) &&
    value.every((pair) => Array.isArray(pair) && pair.length === 2 && isString(pair[0]) && isString(pair[1]))
  );
}

// Checks a message of the helper. Anything that is not an event gives null.
export function parseEvent(value: unknown): LogEvent | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (!isNumber(v.id)) return null;

  if (v.type === "request") {
    if (!isString(v.method) || !isString(v.path) || !isHeaders(v.headers) || !isString(v.body)) return null;
    if (!isNumber(v.body_size) || typeof v.binary !== "boolean" || typeof v.truncated !== "boolean") return null;
    return {
      type: "request",
      id: v.id,
      method: v.method,
      path: v.path,
      headers: v.headers,
      body: v.body,
      body_size: v.body_size,
      binary: v.binary,
      truncated: v.truncated,
    };
  }

  if (v.type === "response") {
    if (!isNumber(v.status) || !isHeaders(v.headers) || !isString(v.body) || !isNumber(v.body_size)) return null;
    if (typeof v.binary !== "boolean" || typeof v.truncated !== "boolean" || !isNumber(v.ms)) return null;
    return {
      type: "response",
      id: v.id,
      status: v.status,
      headers: v.headers,
      body: v.body,
      body_size: v.body_size,
      binary: v.binary,
      truncated: v.truncated,
      ms: v.ms,
    };
  }

  if (v.type === "failed") {
    if (!isString(v.message) || !isNumber(v.ms)) return null;
    return { type: "failed", id: v.id, message: v.message, ms: v.ms };
  }

  return null;
}

// Adds an event to the list. A request makes a new entry; the answer or the failure completes it.
export function applyEvent(entries: Entry[], event: LogEvent): void {
  if (event.type === "request") {
    entries.push({
      id: event.id,
      method: event.method,
      path: event.path,
      requestHeaders: event.headers,
      requestBody: event.body,
      requestSize: event.body_size,
      requestBinary: event.binary,
      requestTruncated: event.truncated,
      responseHeaders: [],
      responseBody: "",
      responseSize: 0,
      responseBinary: false,
      responseTruncated: false,
    });
    if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);
    return;
  }

  // The answer is almost always for one of the last requests
  let entry: Entry | undefined;
  for (let index = entries.length - 1; index >= 0; index--) {
    if (entries[index].id === event.id) {
      entry = entries[index];
      break;
    }
  }
  if (!entry) return;

  entry.ms = event.ms;
  if (event.type === "failed") {
    entry.error = event.message;
    return;
  }
  entry.status = event.status;
  entry.responseHeaders = event.headers;
  entry.responseBody = event.body;
  entry.responseSize = event.body_size;
  entry.responseBinary = event.binary;
  entry.responseTruncated = event.truncated;
}

export const isPending = (entry: Entry): boolean => entry.status === undefined && entry.error === undefined;

// The filter: every word has to be in the method, the path or the status
export function matchesFilter(entry: Entry, filter: string): boolean {
  const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = `${entry.method} ${entry.path} ${entry.status ?? ""}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

export function headerValue(headers: Headers, name: string): string {
  const lower = name.toLowerCase();
  return headers.find(([key]) => key.toLowerCase() === lower)?.[1] ?? "";
}

// How a body is shown: JSON is indented
export const showBody = (body: string, headers: Headers): { text: string; json: boolean } =>
  prettyBody(body, headerValue(headers, "content-type"));

/* ---------- The ports and the address ---------- */

// The port of the proxy: a whole number from 1 to 65535. Otherwise null.
export function parseListenPort(text: string): number | null {
  const value = text.trim();
  if (!/^\d{1,5}$/.test(value)) return null;
  const port = Number(value);
  return port >= 1 && port <= 65535 ? port : null;
}

export type TargetCheck =
  | { ok: true; host: string; port: number }
  | { ok: false; reason: "empty" | "https" | "path" | "remote" | "port" };

// The same rules as the helper, so the problem is explained here, in the language of the user.
// Only plain http, and only addresses of this computer.
export function checkTarget(input: string): TargetCheck {
  const text = input.trim().toLowerCase();
  let rest = text;
  if (text.startsWith("http://")) rest = text.slice(7);
  else if (text.includes("://")) return { ok: false, reason: text.startsWith("https://") ? "https" : "path" };
  if (rest.endsWith("/")) rest = rest.slice(0, -1);
  if (!rest) return { ok: false, reason: "empty" };
  if (/[/?#@]/.test(rest)) return { ok: false, reason: "path" };

  let host: string;
  let portText: string | undefined;
  if (rest.startsWith("[")) {
    const end = rest.indexOf("]");
    if (end < 0) return { ok: false, reason: "path" };
    host = rest.slice(1, end);
    const after = rest.slice(end + 1);
    if (after && !after.startsWith(":")) return { ok: false, reason: "path" };
    portText = after ? after.slice(1) : undefined;
  } else {
    const colon = rest.lastIndexOf(":");
    host = colon < 0 ? rest : rest.slice(0, colon);
    portText = colon < 0 ? undefined : rest.slice(colon + 1);
  }

  let port = 80;
  if (portText !== undefined) {
    const parsed = /^\d{1,5}$/.test(portText) ? Number(portText) : 0;
    if (parsed < 1 || parsed > 65535) return { ok: false, reason: "port" };
    port = parsed;
  }

  const local = host === "localhost" || host === "::1" || /^127(\.\d{1,3}){3}$/.test(host);
  if (!local) return { ok: false, reason: "remote" };
  return { ok: true, host, port };
}

/* ---------- Copy as cURL ---------- */

const quote = (text: string): string => `'${text.replace(/'/g, "'\\''")}'`;

// Headers that curl or the network add by themselves
const SKIPPED = new Set(["host", "content-length", "connection", "keep-alive", "accept-encoding", "proxy-connection", "transfer-encoding", "expect"]);

// A curl command (bash style) that repeats the request against the server itself, not the proxy
export function toCurl(entry: Entry, target: string): string {
  const parts = ["curl"];
  if (entry.method === "HEAD") parts.push("--head");
  else if (entry.method !== "GET") parts.push("-X", entry.method);
  parts.push(quote(`http://${target}${entry.path}`));
  for (const [name, value] of entry.requestHeaders) {
    if (!SKIPPED.has(name.toLowerCase())) parts.push("-H", quote(`${name}: ${value}`));
  }
  if (entry.requestBody && !entry.requestBinary) parts.push("--data-raw", quote(entry.requestBody));
  return parts.join(" ");
}

/* ---------- Send again ---------- */

export type ReplayBlock = "binary" | "truncated" | "upgrade";

// Why a request of the log cannot be sent again. Null if it can.
export function replayBlock(entry: Entry): ReplayBlock | null {
  if (headerValue(entry.requestHeaders, "upgrade")) return "upgrade";
  if (entry.requestBinary) return "binary";
  if (entry.requestTruncated) return "truncated";
  return null;
}

// The message that asks the helper to send the request again through the proxy
export function toReplayMessage(entry: Entry): {
  type: "replay";
  method: string;
  path: string;
  headers: Headers;
  body: string;
} {
  return {
    type: "replay",
    method: entry.method,
    path: entry.path,
    headers: entry.requestHeaders,
    body: entry.requestBody,
  };
}

// The request that was just sent again: the first new request that looks like it is the one to select
export type PendingReplay = { method: string; path: string; until: number };

// How long, in milliseconds, the new request is waited for
export const REPLAY_WAIT_MS = 15_000;

export function isReplayOf(pending: PendingReplay | null, event: LogEvent, now: number): boolean {
  return (
    pending !== null &&
    event.type === "request" &&
    now <= pending.until &&
    event.method === pending.method &&
    event.path === pending.path
  );
}
