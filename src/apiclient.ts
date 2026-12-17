// The API client: one request at a time, with its response. The responses are never saved.
// What the user chooses to keep (saved requests and variables) lives in saved.ts.

import {
  cleanHeaders,
  clip,
  formatDuration,
  hasBody,
  isTextual,
  mediaType,
  METHODS,
  originPattern,
  parseUrl,
  prettyBody,
  statusKind,
  withDefaultContentType,
  type HeaderRow,
} from "./api";
import { t } from "./i18n";
import { icon, type IconName } from "./icons";
import { formatSize } from "./json";
import {
  buildApiExport,
  cleanVariables,
  loadSaved,
  loadVariables,
  MAX_SAVED,
  mergeRequests,
  mergeVariables,
  newId,
  parseApiExport,
  removeRequest,
  saveRequest,
  sortByName,
  storeSaved,
  storeVariables,
  substitute,
  toCurl,
  type SavedRequest,
  type VariableRow,
} from "./saved";
import { createStatus } from "./status";

// A request that gets no answer after this many seconds is cancelled
const TIMEOUT_SECONDS = 30;

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

type Options = {
  // Shows this text in the JSON viewer
  openInViewer: (text: string) => void;
  // Runs after a success message (the logo rocks)
  onSuccess: () => void;
};

export function initApi(options: Options): { focus: () => void } {
  const methodSelect = $<HTMLSelectElement>("#api-method");
  const urlInput = $<HTMLInputElement>("#api-url");
  const sendButton = $<HTMLButtonElement>("#api-send");
  const headersBox = $<HTMLDivElement>("#api-headers");
  const bodyArea = $<HTMLTextAreaElement>("#api-body");
  const noBody = $<HTMLParagraphElement>("#api-no-body");
  const summary = $<HTMLDivElement>("#api-summary");
  const badge = $<HTMLSpanElement>("#api-badge");
  const meta = $<HTMLSpanElement>("#api-meta");
  const copyButton = $<HTMLButtonElement>("#api-copy");
  const viewButton = $<HTMLButtonElement>("#api-view");
  const emptyMessage = $<HTMLParagraphElement>("#api-empty");
  const note = $<HTMLParagraphElement>("#api-note");
  const out = $<HTMLPreElement>("#api-out");
  const responseHeaders = $<HTMLDetailsElement>("#api-resp-headers");
  const responseHeadersTitle = $<HTMLElement>("#api-resp-headers summary");
  const responseHeaderList = $<HTMLUListElement>("#api-header-list");
  const setStatus = createStatus($<HTMLParagraphElement>("#api-status"), options.onSuccess);

  methodSelect.setAttribute("aria-label", t("apiMethod"));
  urlInput.setAttribute("aria-label", t("apiUrlLabel"));
  bodyArea.setAttribute("aria-label", t("apiBody"));
  for (const method of METHODS) methodSelect.append(new Option(method, method));

  /* ---------- Request: headers and body ---------- */

  function iconButton(name: IconName, label: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-btn";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.append(icon(name, 16));
    button.addEventListener("click", onClick);
    return button;
  }

  function headerInput(className: string, placeholder: string): HTMLInputElement {
    const input = document.createElement("input");
    input.type = "text";
    input.className = className;
    input.placeholder = placeholder;
    input.setAttribute("aria-label", placeholder);
    input.autocomplete = "off";
    input.spellcheck = false;
    return input;
  }

  function addHeaderRow(initial?: HeaderRow): HTMLInputElement {
    const row = document.createElement("div");
    row.className = "api-header-row";

    const name = headerInput("h-name", t("apiHeaderName"));
    name.setAttribute("list", "api-header-names");
    const value = headerInput("h-value", t("apiHeaderValue"));
    name.value = initial?.name ?? "";
    value.value = initial?.value ?? "";
    const remove = iconButton("close", t("apiRemoveHeader"), () => {
      row.remove();
      if (!headersBox.children.length) addHeaderRow();
    });
    remove.classList.add("danger");

    row.append(name, value, remove);
    headersBox.append(row);
    return name;
  }

  function readHeaderRows(): HeaderRow[] {
    return [...headersBox.querySelectorAll<HTMLElement>(".api-header-row")].map((row) => ({
      name: row.querySelector<HTMLInputElement>(".h-name")!.value,
      value: row.querySelector<HTMLInputElement>(".h-value")!.value,
    }));
  }

  function setHeaderRows(rows: HeaderRow[]): void {
    headersBox.replaceChildren();
    for (const row of rows) addHeaderRow(row);
    if (!headersBox.children.length) addHeaderRow();
  }

  $<HTMLButtonElement>("#api-add-header").addEventListener("click", () => addHeaderRow().focus());
  addHeaderRow();

  // GET and HEAD have no body, so the box is replaced by a short note
  function updateBodyBox(): void {
    const allowed = hasBody(methodSelect.value);
    bodyArea.hidden = !allowed;
    noBody.hidden = allowed;
    noBody.textContent = t("apiNoBody", methodSelect.value);
  }

  methodSelect.addEventListener("change", updateBodyBox);
  updateBodyBox();

  /* ---------- Response ---------- */

  // What the buttons of the response work with
  let shownText = "";
  let shownIsJson = false;

  function showEmpty(): void {
    summary.hidden = true;
    out.hidden = true;
    note.hidden = true;
    responseHeaders.hidden = true;
    emptyMessage.hidden = false;
  }

  function showResponse(response: Response, buffer: ArrayBuffer, elapsed: number): void {
    const type = response.headers.get("content-type") ?? "";
    const size = buffer.byteLength;

    badge.textContent = `${response.status} ${response.statusText}`.trim();
    badge.dataset.kind = statusKind(response.status);
    meta.textContent = t("apiMeta", formatDuration(elapsed), formatSize(size));

    const entries = [...response.headers.entries()];
    responseHeaderList.replaceChildren(
      ...entries.map(([name, value]) => {
        const li = document.createElement("li");
        const key = document.createElement("span");
        key.className = "hk";
        key.textContent = name;
        const text = document.createElement("span");
        text.textContent = value;
        li.append(key, text);
        return li;
      }),
    );
    responseHeadersTitle.textContent = t("apiResponseHeaders", entries.length);
    responseHeaders.hidden = entries.length === 0;

    shownText = "";
    shownIsJson = false;
    let message = "";

    if (size === 0) {
      message = t("apiBodyEmpty");
    } else if (!isTextual(type)) {
      message = t("apiBinary", mediaType(type));
    } else {
      const pretty = prettyBody(new TextDecoder().decode(buffer), type);
      shownText = pretty.text;
      shownIsJson = pretty.json;
      const shown = clip(pretty.text);
      out.textContent = shown.text;
      if (shown.clipped) message = t("apiTruncated", shown.text.length);
    }

    out.hidden = !shownText;
    note.textContent = message;
    note.hidden = !message;
    copyButton.hidden = !shownText;
    viewButton.hidden = !shownIsJson;
    summary.hidden = false;
    emptyMessage.hidden = true;
  }

  copyButton.addEventListener("click", () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(shownText);
        setStatus(t("apiBodyCopied"), "ok");
      } catch (error) {
        setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
      }
    })();
  });

  viewButton.addEventListener("click", () => options.openInViewer(shownText));

  /* ---------- Variables ---------- */

  const varsBox = $<HTMLDivElement>("#api-vars-box");
  const varsTitle = $<HTMLElement>("#api-vars summary");

  function readVariableRows(): VariableRow[] {
    return [...varsBox.querySelectorAll<HTMLElement>(".api-var-row")].map((row) => ({
      name: row.querySelector<HTMLInputElement>(".v-name")!.value,
      value: row.querySelector<HTMLInputElement>(".v-value")!.value,
    }));
  }

  function updateVarsTitle(): void {
    const count = readVariableRows().filter((row) => row.name.trim()).length;
    varsTitle.textContent = t("apiVarsTitle", count);
  }

  let storeTimer = 0;
  // Keeps the variables a moment after the last key, so typing does not write on every letter
  function keepVariables(): void {
    updateVarsTitle();
    window.clearTimeout(storeTimer);
    storeTimer = window.setTimeout(() => void storeVariables(readVariableRows()), 300);
  }

  function addVariableRow(initial?: VariableRow): HTMLInputElement {
    const row = document.createElement("div");
    row.className = "api-var-row";

    const name = headerInput("v-name", t("apiVarName"));
    const value = headerInput("v-value", t("apiVarValue"));
    name.value = initial?.name ?? "";
    value.value = initial?.value ?? "";
    name.addEventListener("input", keepVariables);
    value.addEventListener("input", keepVariables);
    const remove = iconButton("close", t("apiRemoveVar"), () => {
      row.remove();
      if (!varsBox.children.length) addVariableRow();
      keepVariables();
    });
    remove.classList.add("danger");

    row.append(name, value, remove);
    varsBox.append(row);
    return name;
  }

  $<HTMLButtonElement>("#api-add-var").addEventListener("click", () => addVariableRow().focus());

  /* ---------- Saved requests ---------- */

  const saveName = $<HTMLInputElement>("#api-save-name");
  const savedList = $<HTMLUListElement>("#api-saved-list");
  const savedEmpty = $<HTMLParagraphElement>("#api-saved-empty");
  const savedTitle = $<HTMLElement>("#api-saved summary");
  saveName.setAttribute("aria-label", t("apiSaveName"));
  saveName.maxLength = 80;

  let saved: SavedRequest[] = [];

  function renderSaved(): void {
    savedTitle.textContent = t("apiSavedTitle", saved.length);
    savedEmpty.hidden = saved.length > 0;
    savedList.replaceChildren(
      ...sortByName(saved).map((request) => {
        const li = document.createElement("li");
        const load = document.createElement("button");
        load.type = "button";
        load.className = "api-saved-load";
        load.title = t("apiSavedLoad", request.name);
        const method = document.createElement("span");
        method.className = "api-saved-method";
        method.textContent = request.method;
        const name = document.createElement("span");
        name.className = "api-saved-name";
        name.textContent = request.name;
        load.append(method, name);
        load.addEventListener("click", () => loadRequest(request));

        const remove = iconButton("trash", t("apiSavedDelete", request.name), () => {
          void (async () => {
            saved = removeRequest(saved, request.id);
            await storeSaved(saved);
            renderSaved();
            setStatus(t("apiSavedDeleted"), "ok");
          })();
        });
        remove.classList.add("danger");
        li.append(load, remove);
        return li;
      }),
    );
  }

  function loadRequest(request: SavedRequest): void {
    methodSelect.value = (METHODS as readonly string[]).includes(request.method) ? request.method : "GET";
    urlInput.value = request.url;
    setHeaderRows(request.headers);
    bodyArea.value = request.body;
    saveName.value = request.name;
    updateBodyBox();
    setStatus("");
    urlInput.focus();
  }

  async function saveCurrent(): Promise<void> {
    await ready;
    const name = saveName.value.trim();
    if (!name) {
      setStatus(t("apiErrSaveName"), "error");
      saveName.focus();
      return;
    }
    const request: SavedRequest = {
      id: newId(),
      name,
      method: methodSelect.value,
      url: urlInput.value.trim(),
      headers: readHeaderRows().filter((row) => row.name.trim() || row.value.trim()),
      body: bodyArea.value,
    };
    const next = saveRequest(saved, request);
    if (!next) {
      setStatus(t("apiErrSaveFull", MAX_SAVED), "error");
      return;
    }
    saved = next;
    try {
      await storeSaved(saved);
    } catch (error) {
      setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
      return;
    }
    renderSaved();
    setStatus(t("apiSavedOk", name), "ok");
  }

  $<HTMLButtonElement>("#api-save").addEventListener("click", () => void saveCurrent());
  saveName.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void saveCurrent();
    }
  });

  /* ---------- Export and import ---------- */

  const importFile = $<HTMLInputElement>("#api-import-file");

  function setVariableRows(rows: VariableRow[]): void {
    varsBox.replaceChildren();
    for (const row of rows) addVariableRow(row);
    if (!varsBox.children.length) addVariableRow();
    updateVarsTitle();
  }

  $<HTMLButtonElement>("#api-export").addEventListener("click", () => {
    void (async () => {
      await ready;
      const variables = readVariableRows().filter((row) => row.name.trim());
      if (saved.length === 0 && variables.length === 0) {
        setStatus(t("apiExportEmpty"));
        return;
      }
      const blob = new Blob([buildApiExport(saved, variables)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `skiff-api-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setStatus(t("apiExported", saved.length, variables.length), "ok");
    })();
  });

  $<HTMLButtonElement>("#api-import").addEventListener("click", () => importFile.click());

  importFile.addEventListener("change", () => {
    const file = importFile.files?.[0];
    if (!file) return;

    void (async () => {
      try {
        await ready;
        const incoming = parseApiExport(await file.text());
        if (!incoming) {
          setStatus(t("apiErrImport"), "error");
          return;
        }
        const merged = mergeRequests(saved, incoming.requests);
        const rows = mergeVariables(readVariableRows(), incoming.variables);
        saved = merged.list;
        await Promise.all([storeSaved(saved), storeVariables(rows)]);
        setVariableRows(rows);
        renderSaved();
        const text = t("apiImported", merged.added, merged.updated, incoming.variables.length);
        setStatus(
          merged.skipped > 0 ? `${text} ${t("apiImportSkipped", merged.skipped, MAX_SAVED)}` : text,
          "ok",
        );
      } catch (error) {
        setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
      } finally {
        importFile.value = "";
      }
    })();
  });

  // Saved requests and variables are read once, when the page opens
  const ready = Promise.all([loadSaved(), loadVariables()])
    .then(([requests, rows]) => {
      saved = requests;
      for (const row of rows) addVariableRow(row);
      if (!varsBox.children.length) addVariableRow();
    })
    .catch(() => {
      if (!varsBox.children.length) addVariableRow();
    })
    .finally(() => {
      renderSaved();
      updateVarsTitle();
    });

  /* ---------- Preparing the request ---------- */

  type Prepared = { method: string; url: URL; headers: [string, string][]; body?: string };

  // Checks what the user wrote and fills in the variables. Shows the problem and returns null if there is one.
  function prepare(): Prepared | null {
    setStatus("");
    if (!urlInput.value.trim()) {
      setStatus(t("apiErrNoUrl"), "error");
      urlInput.focus();
      return null;
    }

    const variables = cleanVariables(readVariableRows());
    if (variables.problem) {
      const { kind, name } = variables.problem;
      setStatus(kind === "name" ? t("apiErrVarName", name) : t("apiErrVarDuplicate", name), "error");
      return null;
    }

    const missing: string[] = [];
    const fill = (text: string): string => {
      const result = substitute(text, variables.values);
      for (const name of result.missing) if (!missing.includes(name)) missing.push(name);
      return result.text;
    };
    const address = fill(urlInput.value);
    const rows = readHeaderRows().map((row) => ({ name: row.name, value: fill(row.value) }));
    const text = fill(bodyArea.value);
    if (missing.length) {
      setStatus(t("apiErrVarMissing", missing.map((name) => `{{${name}}}`).join(", ")), "error");
      return null;
    }

    const url = parseUrl(address);
    if (!url) {
      setStatus(t("apiErrInvalidUrl"), "error");
      urlInput.focus();
      return null;
    }

    const cleaned = cleanHeaders(rows);
    if (cleaned.invalid !== undefined) {
      setStatus(t("apiErrHeader", cleaned.invalid), "error");
      return null;
    }

    const method = methodSelect.value;
    return {
      method,
      url,
      headers: withDefaultContentType(cleaned.headers, method, text),
      body: hasBody(method) && text.trim() ? text : undefined,
    };
  }

  /* ---------- Copy as cURL ---------- */

  $<HTMLButtonElement>("#api-curl").addEventListener("click", () => {
    void (async () => {
      const request = prepare();
      if (!request) return;
      try {
        await navigator.clipboard.writeText(toCurl({ ...request, url: request.url.href }));
        setStatus(t("apiCurlCopied"), "ok");
      } catch (error) {
        setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
      }
    })();
  });

  /* ---------- Sending ---------- */

  let controller: AbortController | null = null;

  // The Send button becomes Cancel while a request is on its way
  function setSending(sending: boolean): void {
    const label = document.createElement("span");
    label.textContent = sending ? t("cancelButton") : t("apiSend");
    sendButton.replaceChildren(icon(sending ? "close" : "play", 16), label);
  }

  async function send(): Promise<void> {
    if (controller) {
      controller.abort();
      return;
    }

    await ready;
    const request = prepare();
    if (!request) return;
    const { method, url } = request;

    // The first call to a host asks the user. Once allowed, the browser does not ask again.
    try {
      const granted = await chrome.permissions.request({ origins: [originPattern(url)] });
      if (!granted) {
        setStatus(t("apiErrPermission", url.host), "error");
        return;
      }
    } catch (error) {
      setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
      return;
    }

    const abort = new AbortController();
    controller = abort;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      abort.abort();
    }, TIMEOUT_SECONDS * 1000);
    setSending(true);

    const started = performance.now();
    try {
      const response = await fetch(url, {
        method,
        headers: request.headers,
        body: request.body,
        signal: abort.signal,
        // No cookies: this is a plain API call, not a visit to the site
        credentials: "omit",
        cache: "no-store",
      });
      const buffer = await response.arrayBuffer();
      showResponse(response, buffer, performance.now() - started);
      options.onSuccess();
    } catch {
      if (abort.signal.aborted) {
        setStatus(timedOut ? t("apiErrTimeout", TIMEOUT_SECONDS) : t("apiCancelled"), "error");
      } else {
        setStatus(t("apiErrNetwork", url.host), "error");
      }
    } finally {
      window.clearTimeout(timer);
      controller = null;
      setSending(false);
    }
  }

  sendButton.addEventListener("click", () => void send());
  urlInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") void send();
  });
  // Ctrl+Enter sends from anywhere in the panel, including the body box
  $<HTMLElement>("#panel-api").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void send();
    }
  });

  setSending(false);
  showEmpty();
  return { focus: () => urlInput.focus() };
}
