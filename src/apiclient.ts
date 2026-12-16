// The API client: one request at a time, with its response. Nothing is saved.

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

  function addHeaderRow(): HTMLInputElement {
    const row = document.createElement("div");
    row.className = "api-header-row";

    const name = headerInput("h-name", t("apiHeaderName"));
    name.setAttribute("list", "api-header-names");
    const value = headerInput("h-value", t("apiHeaderValue"));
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

    setStatus("");
    if (!urlInput.value.trim()) {
      setStatus(t("apiErrNoUrl"), "error");
      urlInput.focus();
      return;
    }
    const url = parseUrl(urlInput.value);
    if (!url) {
      setStatus(t("apiErrInvalidUrl"), "error");
      urlInput.focus();
      return;
    }

    const method = methodSelect.value;
    const cleaned = cleanHeaders(readHeaderRows());
    if (cleaned.invalid !== undefined) {
      setStatus(t("apiErrHeader", cleaned.invalid), "error");
      return;
    }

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
      const body = hasBody(method) && bodyArea.value.trim() ? bodyArea.value : undefined;
      const response = await fetch(url, {
        method,
        headers: withDefaultContentType(cleaned.headers, method, bodyArea.value),
        body,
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