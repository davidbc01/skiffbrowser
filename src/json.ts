// Pure helpers for the JSON viewer: parsing with a readable error position, paths, stats and search.
// Nothing here touches the page, so it is easy to test.

export type ParseResult =
  | { ok: true; value: unknown }
  | { ok: false; message: string; line?: number; column?: number };

// Finds where the text stops being valid JSON, as an offset (or -1 if it is valid).
// The engine's own message does not always say where, so this walks the text itself.
function findErrorPosition(text: string): number {
  let i = 0;
  const fail = (): never => {
    throw i;
  };
  const skipSpace = () => {
    while (i < text.length && " \t\n\r".includes(text[i])) i++;
  };

  const readString = () => {
    i++; // opening quote
    for (;;) {
      const char = text[i];
      if (char === undefined) fail();
      if (char === '"') {
        i++;
        return;
      }
      if (char === "\\") {
        i++;
        const escape = text[i];
        if (escape !== undefined && '"\\/bfnrt'.includes(escape)) i++;
        else if (escape === "u" && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 1, i + 5))) i += 5;
        else fail();
      } else if (char < " ") {
        fail();
      } else {
        i++;
      }
    }
  };

  const readNumber = () => {
    const pattern = /-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y;
    pattern.lastIndex = i;
    const match = pattern.exec(text);
    if (!match) fail();
    i += match![0].length;
  };

  const readValue = (): void => {
    skipSpace();
    const char = text[i];

    if (char === "{") {
      i++;
      skipSpace();
      if (text[i] === "}") {
        i++;
        return;
      }
      for (;;) {
        skipSpace();
        if (text[i] !== '"') fail();
        readString();
        skipSpace();
        if (text[i] !== ":") fail();
        i++;
        readValue();
        skipSpace();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "}") {
          i++;
          return;
        }
        fail();
      }
    }

    if (char === "[") {
      i++;
      skipSpace();
      if (text[i] === "]") {
        i++;
        return;
      }
      for (;;) {
        readValue();
        skipSpace();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "]") {
          i++;
          return;
        }
        fail();
      }
    }

    if (char === '"') return readString();
    if (char === "-" || (char !== undefined && char >= "0" && char <= "9")) return readNumber();

    for (const word of ["true", "false", "null"]) {
      if (text.startsWith(word, i)) {
        i += word.length;
        return;
      }
    }
    fail();
  };

  try {
    readValue();
    skipSpace();
    if (i < text.length) fail();
    return -1;
  } catch (error) {
    // A number is the offset of the error. Anything else (like a stack overflow) is "unknown"
    return typeof error === "number" ? error : -1;
  }
}

export function parseJson(text: string): ParseResult {
  const clean = text.replace(/^\uFEFF/, "");
  try {
    return { ok: true, value: JSON.parse(clean) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    // Our own search first, so the position is the same in every browser. The engine's offset is the fallback.
    let position = findErrorPosition(clean);
    if (position < 0) {
      const match = /position (\d+)/.exec(message);
      if (!match) return { ok: false, message };
      position = Number(match[1]);
    }

    // The offset becomes a line and a column, both starting at 1
    const before = clean.slice(0, position);
    return {
      ok: false,
      message,
      line: before.split("\n").length,
      column: position - before.lastIndexOf("\n"),
    };
  }
}

export const isContainer = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

// Path of a child in the form $.users[0].name. Keys that are not plain names use ["my key"].
export function childPath(parent: string, key: string | number): string {
  if (typeof key === "number") return `${parent}[${key}]`;
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}

export type Stats = {
  // Every value in the document, containers included
  nodes: number;
  // Keys of objects (array items are not keys)
  keys: number;
  // Levels of nesting: 0 for a plain value, 1 for {}, 2 for {"a": {}}
  depth: number;
};

export function analyze(value: unknown): Stats {
  if (!isContainer(value)) return { nodes: 1, keys: 0, depth: 0 };

  const children = Array.isArray(value) ? value : Object.values(value);
  const stats: Stats = { nodes: 1, keys: Array.isArray(value) ? 0 : children.length, depth: 1 };
  for (const child of children) {
    const inner = analyze(child);
    stats.nodes += inner.nodes;
    stats.keys += inner.keys;
    stats.depth = Math.max(stats.depth, inner.depth + 1);
  }
  return stats;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Text of a value for the screen: strings keep their quotes and long ones are cut
export function previewValue(value: unknown, max = 300): string {
  const text = typeof value === "string" ? JSON.stringify(value) : String(value);
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// Text of a value for the clipboard: a string without quotes, a container as formatted JSON
export function valueToText(value: unknown): string {
  if (typeof value === "string") return value;
  if (isContainer(value)) return JSON.stringify(value, null, 2);
  return String(value);
}

export type Match = { path: string; value: unknown };

// Finds keys and plain values that contain the text (ignoring case), in document order
export function searchJson(
  root: unknown,
  query: string,
  limit = 200,
): { matches: Match[]; capped: boolean } {
  const needle = query.trim().toLowerCase();
  const matches: Match[] = [];
  let capped = false;
  if (!needle) return { matches, capped };

  const add = (path: string, value: unknown): boolean => {
    if (matches.length >= limit) {
      capped = true;
      return false;
    }
    matches.push({ path, value });
    return true;
  };

  const walk = (value: unknown, path: string): boolean => {
    if (!isContainer(value)) return true;

    const entries: [string | number, unknown][] = Array.isArray(value)
      ? value.map((item, index): [number, unknown] => [index, item])
      : Object.entries(value);

    for (const [key, child] of entries) {
      const childAt = childPath(path, key);
      const keyMatches = typeof key === "string" && key.toLowerCase().includes(needle);
      const valueMatches = !isContainer(child) && String(child).toLowerCase().includes(needle);
      if ((keyMatches || valueMatches) && !add(childAt, child)) return false;
      if (!walk(child, childAt)) return false;
    }
    return true;
  };

  // A document that is just a value, like 42 or "text"
  if (!isContainer(root) && String(root).toLowerCase().includes(needle)) add("$", root);
  walk(root, "$");
  return { matches, capped };
}