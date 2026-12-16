// The Skiff page in its own tab. It has three tabs: the JSON viewer, the API client and the inspector.

import { initApi } from "./apiclient";
import { applyTranslations, t, tn } from "./i18n";
import { applyIcons, icon, type IconName } from "./icons";
import {
  analyze,
  childPath,
  formatSize,
  isContainer,
  parseJson,
  previewValue,
  searchJson,
  valueToText,
  type ParseResult,
  type Stats,
} from "./json";
import { initInspector } from "./inspector";
import { createStatus, type Kind } from "./status";

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const logo = $<SVGSVGElement>(".logo");
const input = $<HTMLTextAreaElement>("#wb-input");
const inputPane = $<HTMLElement>("#wb-input-pane");
const search = $<HTMLInputElement>("#wb-search");
const emptyMessage = $<HTMLParagraphElement>("#wb-empty");
const treeList = $<HTMLUListElement>("#wb-tree");
const matchList = $<HTMLUListElement>("#wb-matches");
const status = $<HTMLParagraphElement>("#status");
const state = $<HTMLParagraphElement>("#wb-state");
const fileInput = $<HTMLInputElement>("#wb-file");

applyTranslations();
applyIcons();
input.setAttribute("aria-label", t("wbInputLabel"));
search.placeholder = t("wbSearchPlaceholder");
search.setAttribute("aria-label", t("wbSearchPlaceholder"));
treeList.setAttribute("aria-label", t("wbTreeLabel"));

// How many children of a container are drawn at once, and how big a tree can be before
// "Expand all" stops at level 3
const PAGE_SIZE = 200;
const BIG_TREE = 5000;

type TreeNode = {
  li: HTMLLIElement;
  expand: (levels: number) => void;
  collapse: () => void;
};

let current: unknown;
let hasValue = false;
let stats: Stats = { nodes: 0, keys: 0, depth: 0 };
let root: TreeNode | null = null;

/* ---------- Messages ---------- */

// The logo rocks once when something goes well
function sail(): void {
  logo.classList.remove("sail");
  void logo.getBoundingClientRect();
  logo.classList.add("sail");
}

logo.addEventListener("animationend", () => logo.classList.remove("sail"));

const setStatus = createStatus(status, sail);

// The line at the bottom: whether the JSON is valid, and its size
function setState(kind: Kind, text: string, detail = ""): void {
  state.dataset.kind = kind;
  const parts: Node[] = [];
  if (kind !== "info") {
    const wrap = document.createElement("span");
    wrap.className = "icon";
    wrap.append(icon(kind === "ok" ? "check" : "alert", 16));
    parts.push(wrap);
  }
  const message = document.createElement("span");
  message.textContent = text;
  parts.push(message);
  if (detail) {
    const extra = document.createElement("span");
    extra.className = "detail";
    extra.textContent = detail;
    parts.push(extra);
  }
  state.replaceChildren(...parts);
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function copy(text: string, message: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    setStatus(message, "ok");
  } catch (error) {
    setStatus(t("statusError", errorMessage(error)), "error");
  }
}

/* ---------- Tree ---------- */

function iconButton(name: IconName, label: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-btn";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(icon(name, 14));
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function span(className: string, text: string): HTMLSpanElement {
  const el = document.createElement("span");
  el.className = className;
  el.textContent = text;
  return el;
}

// Builds the row of one value. The children of a container are only created when it is opened.
function buildNode(key: string | number | null, value: unknown, path: string): TreeNode {
  const li = document.createElement("li");
  li.setAttribute("role", "treeitem");
  const row = document.createElement("div");
  row.className = "row";

  const keyAndColon: HTMLElement[] =
    key === null
      ? []
      : [span("k", typeof key === "number" ? String(key) : JSON.stringify(key)), span("colon", ":")];

  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(
    iconButton("link", t("wbCopyPath"), () => void copy(path, t("wbPathCopied", path))),
    iconButton("copy", t("wbCopyValue"), () => void copy(valueToText(value), t("wbValueCopied"))),
  );

  if (!isContainer(value)) {
    const spacer = document.createElement("span");
    spacer.className = "spacer";
    row.append(
      spacer,
      ...keyAndColon,
      span(`v ${value === null ? "null" : typeof value}`, previewValue(value)),
      actions,
    );
    li.append(row);
    return { li, expand: () => {}, collapse: () => {} };
  }

  const isArray = Array.isArray(value);
  const entries: [string | number, unknown][] = isArray
    ? (value as unknown[]).map((item, index): [number, unknown] => [index, item])
    : Object.entries(value as Record<string, unknown>);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "toggle";
  toggle.setAttribute("aria-label", path);
  toggle.setAttribute("aria-expanded", "false");
  toggle.append(icon("chevron", 14));

  const summary = isArray
    ? tn(entries.length, "wbItemsOne", "wbItemsMany")
    : tn(entries.length, "wbKeysOne", "wbKeysMany");
  row.append(toggle, ...keyAndColon, span("v bracket", isArray ? "[ ]" : "{ }"), span("summary", summary), actions);
  li.append(row);

  let list: HTMLUListElement | null = null;
  let more: HTMLLIElement | null = null;
  let shown = 0;
  const kids: TreeNode[] = [];

  const drawPage = () => {
    if (!list) return;
    more?.remove();
    const next = entries.slice(shown, shown + PAGE_SIZE);
    for (const [childKey, childValue] of next) {
      const node = buildNode(childKey, childValue, childPath(path, childKey));
      kids.push(node);
      list.append(node.li);
    }
    shown += next.length;

    if (shown < entries.length) {
      more = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "more";
      button.textContent = t("wbShowMore", entries.length - shown);
      button.addEventListener("click", drawPage);
      more.append(button);
      list.append(more);
    } else {
      more = null;
    }
  };

  const setOpen = (open: boolean) => {
    toggle.setAttribute("aria-expanded", String(open));
    li.setAttribute("aria-expanded", String(open));
    if (open && !list) {
      list = document.createElement("ul");
      list.setAttribute("role", "group");
      li.append(list);
      drawPage();
    }
    if (list) list.hidden = !open;
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  li.setAttribute("aria-expanded", "false");

  return {
    li,
    expand: (levels) => {
      if (levels <= 0) return;
      setOpen(true);
      for (const kid of kids) kid.expand(levels - 1);
    },
    collapse: () => {
      for (const kid of kids) kid.collapse();
      setOpen(false);
    },
  };
}

/* ---------- Views: empty, tree and search results ---------- */

type View = "empty" | "tree" | "matches";

function showView(view: View): void {
  emptyMessage.hidden = view !== "empty";
  treeList.hidden = view !== "tree";
  matchList.hidden = view !== "matches";
}

function renderMatches(): void {
  const { matches, capped } = searchJson(current, search.value);
  if (matches.length === 0) {
    emptyMessage.textContent = t("wbNoMatches");
    showView("empty");
    return;
  }

  const items = matches.map((match) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "match";
    button.title = t("wbCopyPath");

    const shown = isContainer(match.value)
      ? Array.isArray(match.value)
        ? "[ ]"
        : "{ }"
      : previewValue(match.value, 120);
    const kind = match.value === null ? "null" : isContainer(match.value) ? "bracket" : typeof match.value;
    button.append(span("path", match.path), span(`v ${kind}`, shown));
    button.addEventListener("click", () => void copy(match.path, t("wbPathCopied", match.path)));
    li.append(button);
    return li;
  });

  const note = document.createElement("li");
  note.className = "matches-note";
  note.textContent = capped
    ? t("wbMatchesCapped", matches.length)
    : tn(matches.length, "wbMatchesOne", "wbMatchesMany");
  matchList.replaceChildren(note, ...items);
  showView("matches");
}

function renderTree(): void {
  root = buildNode(null, current, "$");
  treeList.replaceChildren(root.li);
  // The first two levels open, unless the document is huge
  root.expand(stats.nodes > BIG_TREE ? 1 : 2);
  showView("tree");
}

// Search results while there is a search, the tree otherwise
function renderView(): void {
  if (!hasValue) {
    emptyMessage.textContent = t("wbEmpty");
    showView("empty");
    return;
  }
  if (search.value.trim()) renderMatches();
  else renderTree();
}

/* ---------- Loading text ---------- */

function describeError(result: Extract<ParseResult, { ok: false }>): string {
  return result.line !== undefined && result.column !== undefined
    ? t("wbInvalid", result.line, result.column)
    : t("wbInvalidNoPosition");
}

// The text of the line where the error is, so the message does not depend on the language of the engine
function errorDetail(text: string, result: Extract<ParseResult, { ok: false }>): string {
  if (result.line === undefined) return result.message;
  return (text.split(/\r?\n/)[result.line - 1] ?? "").trim().slice(0, 80);
}

function loadText(text: string): void {
  if (!text.trim()) {
    hasValue = false;
    current = undefined;
    emptyMessage.textContent = t("wbEmpty");
    showView("empty");
    setState("info", "");
    return;
  }

  const result = parseJson(text);
  if (!result.ok) {
    hasValue = false;
    current = undefined;
    emptyMessage.textContent = t("wbFixIt");
    showView("empty");
    setState("error", describeError(result), errorDetail(text, result));
    return;
  }

  current = result.value;
  hasValue = true;
  stats = analyze(current);
  setState(
    "ok",
    t("wbValid"),
    t("wbStats", formatSize(new Blob([text]).size), stats.keys, stats.depth),
  );
  renderView();
}

function setText(text: string): void {
  input.value = text;
  search.value = "";
  loadText(text);
}

let timer: number | undefined;
input.addEventListener("input", () => {
  setStatus("");
  window.clearTimeout(timer);
  timer = window.setTimeout(() => loadText(input.value), 200);
});

let searchTimer: number | undefined;
search.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(renderView, 150);
});

/* ---------- Toolbar ---------- */

$<HTMLButtonElement>("#wb-paste").addEventListener("click", () => {
  void (async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) throw new Error(t("errClipboardEmpty"));
      setText(text);
      setStatus("");
    } catch (error) {
      setStatus(t("statusError", errorMessage(error)), "error");
    }
  })();
});

async function readFile(file: File): Promise<void> {
  try {
    setText(await file.text());
    setStatus("");
  } catch (error) {
    setStatus(t("statusError", errorMessage(error)), "error");
  }
}

$<HTMLButtonElement>("#wb-open").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) void readFile(file);
  fileInput.value = "";
});

// Reformats the text in the box with the given indentation (undefined = minified)
function reformat(indent: number | undefined): void {
  if (!input.value.trim()) return;
  const result = parseJson(input.value);
  if (!result.ok) {
    setStatus(describeError(result), "error");
    return;
  }
  setStatus("");
  setText(JSON.stringify(result.value, null, indent));
}

$<HTMLButtonElement>("#wb-format").addEventListener("click", () => reformat(2));
$<HTMLButtonElement>("#wb-minify").addEventListener("click", () => reformat(undefined));

$<HTMLButtonElement>("#wb-copy").addEventListener("click", () => {
  if (!input.value.trim()) return;
  void copy(input.value, t("wbTextCopied"));
});

$<HTMLButtonElement>("#wb-clear").addEventListener("click", () => {
  setText("");
  setStatus("");
  input.focus();
});

$<HTMLButtonElement>("#wb-expand").addEventListener("click", () => {
  if (!root || treeList.hidden) return;
  if (stats.nodes > BIG_TREE) {
    root.expand(3);
    setStatus(t("wbBigTree"));
  } else {
    root.expand(Infinity);
  }
});

$<HTMLButtonElement>("#wb-collapse").addEventListener("click", () => {
  if (!root || treeList.hidden) return;
  root.collapse();
  root.expand(1); // the first level stays visible
});

/* ---------- Dropping a file ---------- */

inputPane.addEventListener("dragover", (event) => {
  event.preventDefault();
  inputPane.classList.add("dropping");
});
inputPane.addEventListener("dragleave", () => inputPane.classList.remove("dropping"));
inputPane.addEventListener("drop", (event) => {
  event.preventDefault();
  inputPane.classList.remove("dropping");
  const file = event.dataTransfer?.files[0];
  if (file) void readFile(file);
});

/* ---------- Tabs ---------- */

type Tab = "json" | "api" | "inspector";

const tabButtons: Record<Tab, HTMLButtonElement> = {
  json: $<HTMLButtonElement>("#tab-json"),
  api: $<HTMLButtonElement>("#tab-api"),
  inspector: $<HTMLButtonElement>("#tab-inspector"),
};
const panels: Record<Tab, HTMLElement> = {
  json: $<HTMLElement>("#panel-json"),
  api: $<HTMLElement>("#panel-api"),
  inspector: $<HTMLElement>("#panel-inspector"),
};

// Shows a response in the JSON viewer
function openInViewer(text: string): void {
  setText(text);
  setStatus("");
  showTab("json");
}

const api = initApi({ openInViewer, onSuccess: sail });
const inspector = initInspector({ onSuccess: sail, openInViewer });

const tabTitles: Record<Tab, () => string> = {
  json: () => t("wbTitle"),
  api: () => t("apiTitle"),
  inspector: () => t("insTitle"),
};

function showTab(tab: Tab): void {
  for (const name of ["json", "api", "inspector"] as const) {
    tabButtons[name].setAttribute("aria-pressed", String(name === tab));
    panels[name].hidden = name !== tab;
  }
  document.title = `Skiff - ${tabTitles[tab]()}`;
  history.replaceState(null, "", `#${tab}`);
  if (tab === "api") api.focus();
  else if (tab === "inspector") void inspector.check();
  else input.focus();
}

tabButtons.json.addEventListener("click", () => showTab("json"));
tabButtons.api.addEventListener("click", () => showTab("api"));
tabButtons.inspector.addEventListener("click", () => showTab("inspector"));

/* ---------- Start ---------- */

// Opened from the palette: if the clipboard holds JSON, start with it.
// Anything else in the clipboard is left alone, with no error.
async function startWithClipboard(): Promise<void> {
  try {
    const text = await navigator.clipboard.readText();
    if (text.trim() && parseJson(text).ok) setText(text);
  } catch {
    // The browser may not allow reading the clipboard right now. The page just starts empty.
  }
}

setState("info", "");
showView("empty");
const startHash = location.hash;
showTab(startHash === "#api" ? "api" : startHash === "#inspector" ? "inspector" : "json");
if (startHash === "#clipboard") void startWithClipboard();